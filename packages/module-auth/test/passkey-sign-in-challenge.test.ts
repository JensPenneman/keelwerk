import { decodeBase64Url, encodeBase64Url } from '@keelwerk/core/wire';
import { testOperator } from '@keelwerk/testing';
import { describe, expect, test } from 'vitest';
import { codeOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  configurePasskeys,
  passkeyAnswer,
  registeredPasskey,
  rowById,
  sealedRows,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const origin = 'https://acme.example';

describe.each(['memory', 'pglite'] as const)(
  'the challenge of a passkey sign-in on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('a sign-in writes one used ceremony row, and the same assertion again is invalid', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const startedAt = auth.clock.now();
      const { ceremonyId, options } = await startSignInCeremony(auth);
      expect(await rowById(auth, 'auth.ceremony', ceremonyId)).toBeUndefined();
      const input = { ceremonyId, credential: device.assert(options, { origin }) };
      const done = await auth.request('auth.signInWithPasskey', input);
      expect(done.ok).toBe(true);
      const row = await rowById(auth, 'auth.ceremony', ceremonyId);
      expect(row).toMatchObject({
        kind: 'signIn',
        challenge: options.challenge,
        rpId: 'acme.example',
      });
      expect(row?.subject ?? undefined).toBeUndefined();
      expect(String(row?.usedAt)).toBe(String(startedAt));
      expect(String(row?.expiresAt)).toBe(String(startedAt.add({ minutes: 5 })));
      const sessions = (await sealedRows(auth, 'auth.session')).length;
      expect(codeOf(await auth.request('auth.signInWithPasskey', input))).toBe(
        'auth.ceremony_invalid',
      );
      expect((await sealedRows(auth, 'auth.session')).length).toBe(sessions);
    });

    test('the challenge is 43 base64url characters bound to its ceremony and tenant', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      await configurePasskeys(auth, 'globex');
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const first = await startSignInCeremony(auth);
      expect(first.options.challenge).toHaveLength(43);
      expect(decodeBase64Url(first.options.challenge)).toHaveLength(32);
      // A refused finish burns its ceremony, so each case starts its own.
      const refused = async (
        change: (own: typeof first, other: typeof first) => [string, string],
      ) => {
        const own = await startSignInCeremony(auth);
        const other = await startSignInCeremony(auth);
        const [ceremonyId, challenge] = change(own, other);
        return codeOf(
          await auth.request('auth.signInWithPasskey', {
            ceremonyId,
            credential: device.assert(own.options, { origin, challenge }),
          }),
        );
      };
      // The challenge of one start under the id of another.
      expect(await refused((own, other) => [other.ceremonyId, own.options.challenge])).toBe(
        'auth.ceremony_invalid',
      );
      // A challenge with one byte changed, in the expiry or in the MAC.
      for (const index of [0, 5, 6, 18, 31]) {
        expect(
          await refused((own) => {
            const changed = Uint8Array.from(decodeBase64Url(own.options.challenge) ?? []);
            changed[index] = (changed[index] ?? 0) ^ 1;
            return [own.ceremonyId, encodeBase64Url(changed)];
          }),
          `byte ${index}`,
        ).toBe('auth.ceremony_invalid');
      }
      // A challenge of the other tenant, with its id, sent to this one.
      const foreign = await startSignInCeremony(auth, { tenant: 'globex' });
      expect(
        codeOf(
          await auth.request('auth.signInWithPasskey', {
            ceremonyId: foreign.ceremonyId,
            credential: device.assert(foreign.options, { origin }),
          }),
        ),
      ).toBe('auth.ceremony_invalid');
      // The same, when the other tenant has the same relying party: only its key differs.
      const moved = await auth.client(testOperator(), 'globex').attempt('auth.setRelyingParty', {
        rpId: 'acme.example',
        name: 'The globex tenant',
        origins: [origin],
      });
      expect(moved.ok).toBe(true);
      const sameHost = await startSignInCeremony(auth, { tenant: 'globex' });
      expect(
        codeOf(
          await auth.request('auth.signInWithPasskey', {
            ceremonyId: sameHost.ceremonyId,
            credential: device.assert(sameHost.options, { origin }),
          }),
        ),
      ).toBe('auth.ceremony_invalid');
      // The honest one passes after all those refusals.
      const done = await auth.request('auth.signInWithPasskey', {
        ceremonyId: first.ceremonyId,
        credential: device.assert(first.options, { origin }),
      });
      expect(done.ok).toBe(true);
    });

    test('the expiry ends a challenge to the millisecond', { timeout }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const answer = async () => {
        const { ceremonyId, options } = await startSignInCeremony(auth);
        return { ceremonyId, options };
      };
      const finish = (started: Awaited<ReturnType<typeof answer>>) =>
        auth.request('auth.signInWithPasskey', {
          ceremonyId: started.ceremonyId,
          credential: device.assert(started.options, { origin }),
        });
      const late = await answer();
      auth.clock.advance({ minutes: 5 });
      expect(codeOf(await finish(late))).toBe('auth.ceremony_invalid');
      const inTime = await answer();
      auth.clock.advance({ minutes: 4, seconds: 59, milliseconds: 999 });
      expect((await finish(inTime)).ok).toBe(true);
    });

    test('an upper-case ceremony id signs in', { timeout }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const done = await auth.request('auth.signInWithPasskey', {
        ceremonyId: ceremonyId.toUpperCase(),
        credential: device.assert(options, { origin }),
      });
      expect(passkeyAnswer(done).sessionToken).toBeTruthy();
      expect(await rowById(auth, 'auth.ceremony', ceremonyId)).toBeDefined();
    });
  },
);
