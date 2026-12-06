import type { Principal, UserPrincipal } from '@keelwerk/core';
import { expectReproduces } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, enrol, type Session, signIn, subjectOf } from './support/auth-calls.ts';
import { bootAuth, type StorageKind } from './support/boot-auth.ts';
import { bootBoth } from './support/boot-both.ts';
import { configurePasskeys, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

interface Tenanted {
  readonly backendId: string;
  readonly tenants: Readonly<Record<string, { readonly id: string }>>;
}

/** The principal a bearer session resolves to: a user whose credential reference names the session (17.2.3). */
function holderOf(runtime: Tenanted, subject: string, session: Session): Principal {
  const ref = {
    resolver: 'auth.session',
    principalId: session.sessionId,
    sessionId: session.sessionId,
  };
  return {
    kind: 'user',
    subject: subject as UserPrincipal['subject'],
    subjectRef: null,
    subjectAs: () => null,
    scope: { backend: runtime.backendId, tenant: runtime.tenants.acme?.id ?? null },
    claims: {},
    roles: [],
    memberships: [],
    via: 'auth.session',
    ref,
  };
}

describe.each([
  ['memory', false],
  ['pglite', false],
  ['memory', true],
  ['pglite', true],
] as const)(
  'a passkey command re-decides from its record on %s (accounts selected: %s)',
  (kind: StorageKind, accounts: boolean) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot() {
      const both = await (accounts ? bootBoth(kind) : bootAuth(kind));
      onTestFinished(() => both.runtime.stop());
      await configurePasskeys(both);
      await enrol(both);
      const session = await signIn(both);
      const subject = await subjectOf(both, session);
      return {
        both,
        headers: asBearer(session.sessionToken),
        principal: holderOf(both.runtime, subject, session),
      };
    }

    test('a start that draws a new user handle', { timeout }, async () => {
      const { both, headers, principal } = await boot();
      const commandId = crypto.randomUUID();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        {},
        { headers, commandId },
      );
      expect(started.ok).toBe(true);
      const result = await expectReproduces(both.runtime, { commandId, input: {}, principal });
      expect(result.reproduced).toBe(true);
    });

    test('a start that reuses the user handle of a live passkey', { timeout }, async () => {
      const { both, headers, principal } = await boot();
      expect((await registerPasskey(both, headers, softAuthenticator('P-256'))).ok).toBe(true);
      const commandId = crypto.randomUUID();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        {},
        { headers, commandId },
      );
      expect(started.ok).toBe(true);
      const result = await expectReproduces(both.runtime, { commandId, input: {}, principal });
      expect(result.reproduced).toBe(true);
    });

    // With accounts selected the inline reaction `linkPasskeyProfile` loads and updates the row its own
    // finish created, and a re-decide reads that row as of the position before the finish committed (an open
    // gap that awaits a ruling): the test then expects the failure and turns red as soon as it is closed.
    const finishes = accounts ? test.fails : test;
    finishes('a finish', { timeout }, async () => {
      const { both, headers, principal } = await boot();
      const started = await both.request('auth.startPasskeyRegistration', {}, { headers });
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const input = {
        ceremonyId,
        credential: softAuthenticator('P-256').create(options, { origin: 'https://acme.example' }),
      };
      const commandId = crypto.randomUUID();
      const finished = await both.request('auth.finishPasskeyRegistration', input, {
        headers,
        commandId,
      });
      expect(finished.ok).toBe(true);
      const result = await expectReproduces(both.runtime, { commandId, input, principal });
      expect(result.reproduced).toBe(true);
    });
  },
);
