import { describe, expect, test } from 'vitest';
import { asBearer, asCookie, codeOf, signIn, whoami } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  rowById,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)(
  'passkey sign-in and sessions on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('revoking the passkey ends the sessions it opened and the next sign-in is unknown', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      const id = await registeredPasskey(auth, headers, device);
      const opened = passkeyAnswer(await passkeySignIn(auth, device));
      expect((await whoami(auth, asBearer(opened.sessionToken))).ok).toBe(true);
      const revoked = await auth.request('auth.credential.revoke', { id }, { headers });
      expect(revoked.ok).toBe(true);
      expect(codeOf(await whoami(auth, asBearer(opened.sessionToken)))).toBe(
        'core.unauthenticated',
      );
      expect(codeOf(await passkeySignIn(auth, device))).toBe('auth.unknown_credential');
      // The password session beside it is untouched.
      expect((await whoami(auth, headers)).ok).toBe(true);
    });

    test('a sign-in that presents a session ends it; one that presents none or a stale one ends nothing', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      for (const carrier of [asCookie, asBearer]) {
        const presented = await signIn(auth);
        const answer = passkeyAnswer(
          await passkeySignIn(auth, device, {}, { headers: carrier(presented.sessionToken) }),
        );
        expect(codeOf(await whoami(auth, carrier(presented.sessionToken)))).toBe(
          'core.unauthenticated',
        );
        expect((await whoami(auth, carrier(answer.sessionToken))).ok).toBe(true);
      }
      // None presented: the password session of the test stands.
      passkeyAnswer(await passkeySignIn(auth, device));
      expect((await whoami(auth, headers)).ok).toBe(true);
      // A stale cookie runs the sign-in as anonymous and ends nothing else.
      const stale = await signIn(auth);
      expect(
        (await auth.request('auth.logout', {}, { headers: asCookie(stale.sessionToken) })).ok,
      ).toBe(true);
      passkeyAnswer(
        await passkeySignIn(auth, device, {}, { headers: asCookie(stale.sessionToken) }),
      );
      expect((await whoami(auth, headers)).ok).toBe(true);
    });

    test('the new session counts as a recent sign-in', { timeout }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      auth.clock.advance({ minutes: 30 });
      const old = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: Buffer.alloc(32, 1).toString('base64url') },
        { headers },
      );
      expect(codeOf(old)).toBe('auth.reauthentication_required');
      const answer = passkeyAnswer(await passkeySignIn(auth, device));
      const row = await rowById(auth, 'auth.session', answer.sessionId);
      expect(String(row?.authenticatedAt)).toBe(auth.clock.now().toString());
      const fresh = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: Buffer.alloc(32, 2).toString('base64url') },
        { headers: asBearer(answer.sessionToken) },
      );
      expect(fresh.ok).toBe(true);
    });
  },
);
