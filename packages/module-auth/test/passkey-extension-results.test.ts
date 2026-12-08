import { describe, expect, test } from 'vitest';
import { codeOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  freshHandleNonce,
  registeredPasskey,
  sealedRows,
  signInState,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

/** Values the command fingerprint cannot canonicalise, which `JSON.stringify` writes as `null` or accepts. */
const uncanonical = [{ credProps: { rk: Number.POSITIVE_INFINITY } }, { x: '\ud800' }] as const;
const origin = 'https://acme.example';

describe.each(['memory', 'pglite'] as const)(
  'extension results the fingerprint cannot canonicalise on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('auth.signInWithPasskey answers core.validation, writes nothing and keeps the ceremony', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      const credentialId = await registeredPasskey(auth, headers, device);
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const before = await signInState(auth, credentialId, ceremonyId);
      for (const clientExtensionResults of uncanonical) {
        const commandId = crypto.randomUUID();
        const credential = { ...device.assert(options, { origin }), clientExtensionResults };
        const done = await auth.request(
          'auth.signInWithPasskey',
          { ceremonyId, credential },
          { commandId },
        );
        expect(codeOf(done), JSON.stringify(clientExtensionResults)).toBe('core.validation');
        expect(await auth.inUnit((unit) => unit.receipts.get(commandId))).toBeUndefined();
        expect(await signInState(auth, credentialId, ceremonyId)).toEqual(before);
      }
      const honest = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin }),
      });
      expect(honest.ok).toBe(true);
    });

    test('auth.finishPasskeyRegistration answers core.validation, writes nothing and keeps the ceremony', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const started = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const device = softAuthenticator('Ed25519');
      const ceremonies = await sealedRows(auth, 'auth.ceremony');
      const credentials = await sealedRows(auth, 'auth.credential');
      for (const clientExtensionResults of uncanonical) {
        const commandId = crypto.randomUUID();
        const credential = { ...device.create(options, { origin }), clientExtensionResults };
        const done = await auth.request(
          'auth.finishPasskeyRegistration',
          { ceremonyId, credential },
          { headers, commandId },
        );
        expect(codeOf(done), JSON.stringify(clientExtensionResults)).toBe('core.validation');
        expect(await auth.inUnit((unit) => unit.receipts.get(commandId))).toBeUndefined();
        expect(await sealedRows(auth, 'auth.ceremony')).toEqual(ceremonies);
        expect(await sealedRows(auth, 'auth.credential')).toEqual(credentials);
      }
      const honest = await auth.request(
        'auth.finishPasskeyRegistration',
        { ceremonyId, credential: device.create(options, { origin }) },
        { headers },
      );
      expect(honest.ok).toBe(true);
    });
  },
);
