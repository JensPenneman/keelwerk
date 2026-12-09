import type { Principal, UserPrincipal } from '@keelwerk/core';
import { expectReproduces, testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, enrol, type Session, signIn, subjectOf } from './support/auth-calls.ts';
import { bootAuth, type StorageKind } from './support/boot-auth.ts';
import { bootBoth } from './support/boot-both.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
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

/** The principal of a caller that presented nothing. */
function anonymousOf(runtime: Tenanted): Principal {
  return {
    kind: 'anonymous',
    scope: { backend: runtime.backendId, tenant: runtime.tenants.acme?.id ?? null },
    claims: {},
    roles: [],
    memberships: [],
    via: 'core.invoker',
    ref: null,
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
      const input = { handleNonce: freshHandleNonce() };
      const started = await both.request('auth.startPasskeyRegistration', input, {
        headers,
        commandId,
      });
      expect(started.ok).toBe(true);
      const result = await expectReproduces(both.runtime, { commandId, input, principal });
      expect(result.reproduced).toBe(true);
    });

    test('a start that draws a new user handle does not re-decide with another nonce', {
      timeout,
    }, async () => {
      const { both, headers, principal } = await boot();
      const commandId = crypto.randomUUID();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers, commandId },
      );
      expect(started.ok).toBe(true);
      const other = { handleNonce: freshHandleNonce() };
      await expect(
        expectReproduces(both.runtime, { commandId, input: other, principal }),
      ).rejects.toThrow(/not the one the decision recorded/);
    });

    test('a start that reuses the user handle of a live passkey', { timeout }, async () => {
      const { both, headers, principal } = await boot();
      expect((await registerPasskey(both, headers, softAuthenticator('P-256'))).ok).toBe(true);
      const commandId = crypto.randomUUID();
      const input = { handleNonce: freshHandleNonce() };
      const started = await both.request('auth.startPasskeyRegistration', input, {
        headers,
        commandId,
      });
      expect(started.ok).toBe(true);
      const result = await expectReproduces(both.runtime, { commandId, input, principal });
      expect(result.reproduced).toBe(true);
    });

    test('a finish', { timeout }, async () => {
      const { both, headers, principal } = await boot();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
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
      const redecide = expectReproduces(both.runtime, { commandId, input, principal });
      if (!accounts) {
        expect((await redecide).reproduced).toBe(true);
        return;
      }
      // With accounts selected the inline reaction `linkPasskeyProfile` loads and updates the row its own
      // finish created, and a re-decide does not re-decide that recorded reaction (the core package filed
      // as WP-136 closes the gap): this test turns red when it is closed, and is then made a plain one.
      // The thrown message abbreviates the list of differences; the list itself is the failure's `actual`.
      await expect(redecide).rejects.toMatchObject({
        actual: [
          '3 events were recorded and 2 were re-decided',
          '1 recorded reaction decisions were not re-decided',
        ],
      });
    });

    test('a relying party change', { timeout }, async () => {
      const { both } = await boot();
      const commandId = crypto.randomUUID();
      const input = {
        rpId: 'acme.example',
        name: 'The acme tenant, renamed',
        origins: ['https://acme.example', 'https://app.acme.example'],
      };
      // The same rpId, so the guard lets it pass; the command draws a new challenge key and writes one update.
      const operator = testOperator();
      const changed = await both
        .client(operator, 'acme')
        .attempt('auth.setRelyingParty', input, { commandId });
      expect(changed.ok).toBe(true);
      const result = await expectReproduces(both.runtime, {
        commandId,
        input,
        principal: operator,
      });
      expect(result.reproduced).toBe(true);
    });

    test('a passkey sign-in', { timeout }, async () => {
      const { both, headers } = await boot();
      const device = softAuthenticator('P-256');
      expect((await registerPasskey(both, headers, device)).ok).toBe(true);
      const started = await both.request('auth.startPasskeySignIn', {});
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const input = {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://acme.example' }),
      };
      const commandId = crypto.randomUUID();
      const address = '203.0.113.9';
      expect((await both.request('auth.signInWithPasskey', input, { commandId, address })).ok).toBe(
        true,
      );
      // The session keeps the address of the request, which a record does not hold.
      const result = await expectReproduces(both.runtime, {
        commandId,
        input,
        principal: anonymousOf(both.runtime),
        request: {
          connection: {
            id: 'c1',
            listener: 'http',
            remote: { address, port: 40000 },
            local: { address: '127.0.0.1', port: 8080 },
          },
        },
      });
      expect(result.reproduced).toBe(true);
    });
  },
);
