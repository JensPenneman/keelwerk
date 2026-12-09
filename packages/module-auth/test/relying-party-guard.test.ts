import { type LoggedLine, recordingLogger, testOperator, testPrincipal } from '@keelwerk/testing';
import { describe, expect, test } from 'vitest';
import { asBearer, codeOf, subjectOf } from './support/auth-calls.ts';
import type { BootedAuth, StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  sealedRows,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const movedTo = (rpId: string, over: Record<string, unknown> = {}) => ({
  rpId,
  name: 'The acme tenant',
  origins: [`https://${rpId}`],
  ...over,
});

describe.each(['memory', 'pglite'] as const)(
  'the relying party guard on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    const operator = (auth: BootedAuth) => auth.client(testOperator(), 'acme');
    const eventCount = async (auth: BootedAuth) =>
      (await auth.inUnit((unit) => unit.events.readAll(null, { limit: 5000 }))).events.length;
    const stored = async (auth: BootedAuth) => ({
      rows: await sealedRows(auth, 'auth.relyingParty'),
      events: await eventCount(auth),
    });
    const rpIdOf = async (auth: BootedAuth) =>
      (await sealedRows(auth, 'auth.relyingParty'))[0]?.rpId;

    test('the same rpId with a new name and origins needs no flag', { timeout }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const changed = await operator(auth).attempt('auth.setRelyingParty', {
        rpId: 'acme.example',
        name: 'Renamed',
        origins: ['https://acme.example', 'https://app.acme.example'],
      });
      expect(changed.ok).toBe(true);
      const [row] = await sealedRows(auth, 'auth.relyingParty');
      expect(row).toMatchObject({ rpId: 'acme.example', name: 'Renamed' });
      expect(passkeyAnswer(await passkeySignIn(auth, device)).sessionToken).toBeTruthy();
    });

    test('a new rpId needs no flag when no live passkey is bound to the current one', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      // None at all.
      expect(
        (await operator(auth).attempt('auth.setRelyingParty', movedTo('one.acme.example'))).ok,
      ).toBe(true);
      expect(await rpIdOf(auth)).toBe('one.acme.example');
      // Only a revoked one: a passkey of the current rpId, removed while the password stays.
      await operator(auth).attempt('auth.setRelyingParty', movedTo('acme.example'));
      const credentialId = await registeredPasskey(auth, headers, softAuthenticator('P-256'));
      const removed = await auth.request(
        'auth.credential.revoke',
        { id: credentialId },
        { headers },
      );
      expect(removed.ok).toBe(true);
      expect(
        (await operator(auth).attempt('auth.setRelyingParty', movedTo('two.acme.example'))).ok,
      ).toBe(true);
      // Only one of an earlier rpId: moved once with the flag, then again without it.
      await operator(auth).attempt('auth.setRelyingParty', movedTo('acme.example'));
      await registeredPasskey(auth, headers, softAuthenticator('Ed25519'));
      const away = await operator(auth).attempt(
        'auth.setRelyingParty',
        movedTo('three.acme.example', { abandonPasskeys: true }),
      );
      expect(away.ok).toBe(true);
      expect(
        (await operator(auth).attempt('auth.setRelyingParty', movedTo('four.acme.example'))).ok,
      ).toBe(true);
      expect(await rpIdOf(auth)).toBe('four.acme.example');
    });

    test('a new rpId under a live passkey is auth.relying_party_in_use, writes nothing, and the passkey still signs in', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const before = await stored(auth);
      for (const flag of [undefined, false]) {
        const refused = await operator(auth).attempt(
          'auth.setRelyingParty',
          movedTo('login.acme.example', flag === undefined ? {} : { abandonPasskeys: flag }),
        );
        expect(refused.ok ? undefined : refused.error.code).toBe('auth.relying_party_in_use');
        expect(refused.ok ? undefined : refused.error.kind).toBe('conflict');
      }
      expect(await stored(auth)).toEqual(before);
      expect(passkeyAnswer(await passkeySignIn(auth, device)).sessionToken).toBeTruthy();
    });

    test('abandonPasskeys moves it with one warn line, and the passkey next sign-in is refused', {
      timeout,
    }, async () => {
      const lines: LoggedLine[] = [];
      const { auth, headers } = await bootPasskeys(kind, {}, recordingLogger(lines));
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      lines.length = 0;
      const moved = await operator(auth).attempt(
        'auth.setRelyingParty',
        movedTo('login.acme.example', { abandonPasskeys: true }),
      );
      expect(moved.ok).toBe(true);
      expect(await rpIdOf(auth)).toBe('login.acme.example');
      const warned = lines.filter((line) => line.message === 'relying party moved with passkeys');
      expect(warned).toHaveLength(1);
      expect(warned[0]).toMatchObject({
        level: 'warn',
        fields: { from: 'acme.example', to: 'login.acme.example' },
      });
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const outcome = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://login.acme.example' }),
      });
      expect(codeOf(outcome)).toBe('auth.passkey_refused');
    });

    test('a session user, an anonymous caller and another resolver are refused, with or without the flag', {
      timeout,
    }, async () => {
      const { auth, headers, session } = await bootPasskeys(kind);
      await registeredPasskey(auth, headers, softAuthenticator('Ed25519'));
      const someone = auth.client(testPrincipal(await subjectOf(auth, session)), 'acme');
      const before = await stored(auth);
      for (const flag of [{}, { abandonPasskeys: true }]) {
        const input = movedTo('login.acme.example', flag);
        const byUser = await auth.request('auth.setRelyingParty', input, {
          headers: asBearer(session.sessionToken),
        });
        expect(codeOf(byUser)).toBe('core.forbidden');
        expect(['core.unauthenticated', 'core.forbidden']).toContain(
          codeOf(await auth.request('auth.setRelyingParty', input)),
        );
        const byOther = await someone.attempt('auth.setRelyingParty', input as never);
        expect(byOther.ok ? undefined : byOther.error.code).toBe('core.forbidden');
      }
      expect(await stored(auth)).toEqual(before);
    });
  },
);
