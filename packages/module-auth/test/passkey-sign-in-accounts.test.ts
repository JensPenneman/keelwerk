import type { Id } from '@keelwerk/core';
import { testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, whoami } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import { bootBoth } from './support/boot-both.ts';
import { configurePasskeys, passkeySignIn, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)(
  'passkey sign-in with accounts on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('the session carries the profile, records the last login and ends with the profile', {
      timeout,
    }, async () => {
      const both = await bootBoth(kind);
      onTestFinished(() => both.runtime.stop());
      await configurePasskeys(both);
      await enrol(both);
      const headers = asBearer((await signIn(both)).sessionToken);
      const device = softAuthenticator('P-256');
      const done = await registerPasskey(both, headers, device);
      if (!done.ok) throw done.error;
      const [profile] = await both.rows('accounts.profile', { sealed: true });

      both.clock.advance({ minutes: 5 });
      const opened = await passkeySignIn(both, device);
      if (!opened.ok) throw opened.error;
      const { sessionToken } = opened.value as { sessionToken: string };
      const who = await whoami(both, asBearer(sessionToken));
      expect(who.ok ? who.value : undefined).toMatchObject({ displayName: profile?.displayName });

      await both.settle();
      const [after] = await both.rows('accounts.profile', { sealed: true });
      expect(String(after?.lastLoginAt)).toBe(both.clock.now().toString());

      const deactivated = await both.client(testOperator()).invoke('accounts.profile.deactivate', {
        id: String(profile?.id) as Id<'accounts.profile'>,
        reason: 'left',
      });
      expect(deactivated).toBeDefined();
      await both.settle();
      expect(codeOf(await whoami(both, asBearer(sessionToken)))).toBe('core.unauthenticated');
    });
  },
);
