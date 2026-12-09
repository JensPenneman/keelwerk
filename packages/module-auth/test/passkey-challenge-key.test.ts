import type { SealedValue } from '@keelwerk/core';
import { findPlaintext, type LoggedLine, recordingLogger, testOperator } from '@keelwerk/testing';
import { describe, expect, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  configurePasskeys,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  sealedRows,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

const json = (value: unknown): string =>
  JSON.stringify(value, (_key, member: unknown) =>
    typeof member === 'bigint' ? member.toString() : member,
  );

/** The relying party row as the kernel sees it, and as the raw store holds it. */
async function relyingPartyRow(auth: BootedAuth) {
  const descriptor = auth.runtime.app.registry.entities.get('auth.relyingParty')?.descriptor;
  if (descriptor === undefined) throw new Error('no auth.relyingParty');
  const select = Object.keys(descriptor.fields);
  const find = (sealed: boolean) =>
    auth.inUnit(async (unit) => (await unit.rows.find(descriptor, { select })).rows[0], { sealed });
  return { descriptor, opened: await find(true), stored: await find(false) };
}

/** The plain key of the tenant: its sealed value opened with the key service. */
async function plainKey(auth: BootedAuth): Promise<string> {
  const sealed = (await relyingPartyRow(auth)).stored?.challengeKey as SealedValue | undefined;
  if (sealed === undefined) throw new Error('the relying party holds no challenge key');
  return new TextDecoder().decode(await auth.inUnit((unit) => unit.keys.openValue(sealed)));
}

describe.each(['memory', 'pglite'] as const)(
  'the challenge key of the relying party on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('the key is in no row, event, decision record, receipt, answer or log line in plain', {
      timeout,
    }, async () => {
      const lines: LoggedLine[] = [];
      const auth = await bootAuth(kind, {}, recordingLogger(lines));
      const walk = walkStore(auth, kind);
      const set = await auth.client(testOperator(), 'acme').attempt('auth.setRelyingParty', {
        rpId: 'acme.example',
        name: 'The acme tenant',
        origins: ['https://acme.example'],
      });
      expect(set.ok).toBe(true);
      await enrol(auth);
      const headers = asBearer((await signIn(auth)).sessionToken);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const started = await auth.request('auth.startPasskeySignIn', {});
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const finished = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://acme.example' }),
      });
      expect(finished.ok).toBe(true);

      const key = await plainKey(auth);
      expect(key).toMatch(/^rpk_[^_]+_[^_]+$/);
      const markers = [key, key.split('_').pop() ?? ''];
      expect(markers[1]?.length).toBeGreaterThan(20);
      const { text } = await walk.contents();
      expect(text.length).toBeGreaterThan(0);
      expect(findPlaintext(text, markers)).toEqual([]);
      expect(lines.some((line) => line.message === 'secret revealed')).toBe(true);
      expect(findPlaintext(json(lines), markers)).toEqual([]);
      expect(findPlaintext(json([set, started, finished]), markers)).toEqual([]);
      const id = String((await relyingPartyRow(auth)).stored?.id);
      const events = await auth.inUnit((unit) =>
        unit.events.readStream({ type: 'auth.relyingParty', id }),
      );
      expect(findPlaintext(json(events), markers)).toEqual([]);
    });

    test('a new setRelyingParty makes an open sign-in challenge invalid', { timeout }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const { ceremonyId, options } = await startSignInCeremony(auth);
      await configurePasskeys(auth);
      const open = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://acme.example' }),
      });
      expect(codeOf(open)).toBe('auth.ceremony_invalid');
      expect(passkeyAnswer(await passkeySignIn(auth, device)).sessionToken).toBeTruthy();
    });

    test('a relying party without a key gets one at the first start, keeps it, and its passkeys sign in', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('P-256');
      await registeredPasskey(auth, headers, device);
      // A row made before the key existed: the key is removed from the stored row.
      const { descriptor, opened } = await relyingPartyRow(auth);
      if (opened === undefined) throw new Error('no relying party');
      await auth.inUnit(
        (unit) => {
          const version = Number(opened.version);
          return unit.rows.update(descriptor, [
            {
              id: String(opened.id),
              expectedVersion: version,
              values: { ...opened, challengeKey: undefined, version },
            },
          ]);
        },
        { sealed: true },
      );
      expect((await relyingPartyRow(auth)).opened?.challengeKey ?? undefined).toBeUndefined();
      // Without a key no sign-in can finish, and nothing breaks.
      const orphan = await auth.request('auth.signInWithPasskey', {
        ceremonyId: crypto.randomUUID(),
        credential: device.assert({ challenge: 'AAAA', rpId: 'acme.example' }),
      });
      expect(codeOf(orphan)).toBe('auth.ceremony_invalid');

      const first = await startSignInCeremony(auth);
      const drawn = json((await relyingPartyRow(auth)).stored?.challengeKey);
      expect(drawn).toContain('"keyId"');
      const second = await startSignInCeremony(auth);
      expect(json((await relyingPartyRow(auth)).stored?.challengeKey)).toBe(drawn);
      for (const started of [first, second]) {
        const done = await auth.request('auth.signInWithPasskey', {
          ceremonyId: started.ceremonyId,
          credential: device.assert(started.options, { origin: 'https://acme.example' }),
        });
        expect(passkeyAnswer(done).sessionToken).toBeTruthy();
      }
      expect(
        (await sealedRows(auth, 'auth.ceremony')).filter((r) => r.kind === 'signIn'),
      ).toHaveLength(2);
    });
  },
);
