import { describe, expect, test } from 'vitest';
import { codeOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  freshHandleNonce,
  passkeySignIn,
  registeredPasskey,
  registerPasskey,
  rowById,
  signInState,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)(
  'passkey sign-in limits on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;
    const start = (auth: Awaited<ReturnType<typeof bootPasskeys>>['auth'], address: string) =>
      auth.request('auth.startPasskeySignIn', {}, { address });

    test('ten calls a minute per address: the eleventh is limited, another address passes', {
      timeout,
    }, async () => {
      const { auth } = await bootPasskeys(kind);
      for (let index = 0; index < 10; index += 1) {
        expect((await start(auth, '203.0.113.7')).ok, String(index)).toBe(true);
      }
      const limited = await start(auth, '203.0.113.7');
      expect(codeOf(limited)).toBe('core.rate_limited');
      expect(limited.ok ? 0 : limited.error.retryAfter).toBeGreaterThan(0);
      expect((await start(auth, '203.0.113.8')).ok).toBe(true);
    });

    test('the finish pays the same address bucket', { timeout }, async () => {
      const { auth } = await bootPasskeys(kind, { addressAttemptsPerMinute: 2 });
      const started = await start(auth, '198.51.100.1');
      if (!started.ok) throw started.error;
      const { ceremonyId } = started.value as { ceremonyId: string };
      const input = {
        ceremonyId,
        credential: { id: '', rawId: '', type: 'public-key', response: {} },
      };
      // The second call from the address is admitted (and refused as invalid input), the third is limited.
      expect(
        codeOf(await auth.request('auth.signInWithPasskey', input, { address: '198.51.100.1' })),
      ).not.toBe('core.rate_limited');
      expect(
        codeOf(await auth.request('auth.signInWithPasskey', input, { address: '198.51.100.1' })),
      ).toBe('core.rate_limited');
    });

    test('IPv6 addresses of one /64 share the address bucket', { timeout }, async () => {
      const { auth } = await bootPasskeys(kind, { addressAttemptsPerMinute: 2 });
      expect((await start(auth, '2001:db8:1:2::1')).ok).toBe(true);
      expect((await start(auth, '2001:db8:1:2::2')).ok).toBe(true);
      expect(codeOf(await start(auth, '2001:db8:1:2:ffff::9'))).toBe('core.rate_limited');
      expect((await start(auth, '2001:db8:1:3::1')).ok).toBe(true);
    });

    test('the registration starts of signed-in people are limited together per tenant, from any address', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind, { ceremonyStartsPerMinute: 3 });
      const register = (address: string) =>
        auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers, address },
        );
      for (const address of ['192.0.2.1', '192.0.2.2', '192.0.2.3']) {
        expect((await register(address)).ok, address).toBe(true);
      }
      expect(codeOf(await register('192.0.2.4'))).toBe('core.rate_limited');
      expect((await start(auth, '192.0.2.5')).ok).toBe(true);
    });

    test('a refused sign-in burns its ceremony under every spelling of the id', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      const credentialId = await registeredPasskey(auth, headers, device);
      const { ceremonyId, options } = await startSignInCeremony(auth);
      expect(ceremonyId).toMatch(/[a-f]/);
      const before = await signInState(auth, credentialId, ceremonyId);
      const origin = 'https://acme.example';
      const refused = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin, flipSignature: true }),
      });
      expect(codeOf(refused)).toBe('auth.passkey_refused');
      const honest = await auth.request('auth.signInWithPasskey', {
        ceremonyId: ceremonyId.toUpperCase(),
        credential: device.assert(options, { origin }),
      });
      expect(codeOf(honest)).toBe('core.rate_limited');
      expect(await signInState(auth, credentialId, ceremonyId)).toEqual(before);
      expect(await rowById(auth, 'auth.ceremony', ceremonyId)).toBeUndefined();
    });

    test('the seventh sign-in of one passkey in a minute is limited, and passes a minute later', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      const done = await registerPasskey(auth, headers, device);
      if (!done.ok) throw done.error;
      for (let index = 0; index < 6; index += 1) {
        expect((await passkeySignIn(auth, device)).ok, String(index)).toBe(true);
      }
      const limited = await passkeySignIn(auth, device);
      expect(codeOf(limited)).toBe('core.rate_limited');
      expect(limited.ok ? 0 : limited.error.retryAfter).toBeGreaterThan(0);
      auth.clock.advance({ seconds: 61 });
      expect((await passkeySignIn(auth, device)).ok).toBe(true);
    });
  },
);
