import type { Principal } from '@keelwerk/core';
import { expectReproduces } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, enrol, signIn, subjectOf, whoami } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import { type BootedBoth, bootBoth } from './support/boot-both.ts';
import { issueLink, linkAnswer } from './support/link-calls.ts';
import { configurePasskeys, freshHandleNonce } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const address = '203.0.113.9';

describe.each(['memory', 'pglite'] as const)(
  'passkey links with accounts on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot() {
      const both = await bootBoth(kind);
      onTestFinished(() => both.runtime.stop());
      await configurePasskeys(both);
      return both;
    }

    /** Starts and finishes a link registration with a command id of its own for the finish. */
    async function finish(both: BootedBoth, token: string) {
      const started = await both.request('auth.startLinkRegistration', {
        token,
        handleNonce: freshHandleNonce(),
      });
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const input = {
        ceremonyId,
        credential: softAuthenticator('P-256').create(options, { origin: 'https://acme.example' }),
      };
      const commandId = crypto.randomUUID();
      const outcome = await both.request('auth.finishLinkRegistration', input, {
        commandId,
        address,
      });
      return { commandId, input, answer: linkAnswer(outcome) };
    }

    const anonymous = (both: BootedBoth): Principal => ({
      kind: 'anonymous',
      scope: { backend: both.runtime.backendId, tenant: both.runtime.tenants.acme?.id ?? null },
      claims: {},
      roles: [],
      memberships: [],
      via: 'core.invoker',
      ref: null,
    });
    const request = {
      connection: {
        id: 'c1',
        listener: 'http',
        remote: { address, port: 40000 },
        local: { address: '127.0.0.1', port: 8080 },
      },
    } as const;

    test('a link for a profile subject gives a passkey with the profile and a session of the profile', {
      timeout,
    }, async () => {
      const both = await boot();
      await enrol(both);
      const subject = await subjectOf(both, await signIn(both));
      const { token } = await issueLink(both, { subject });
      const { answer } = await finish(both, token);
      expect(answer.subject).toBe(subject);
      const [profile] = await both.rows('accounts.profile', { sealed: true });
      const credential = (await both.rows('auth.credential', { sealed: true })).find(
        (row) => row.id === answer.credentialId,
      );
      expect(credential).toMatchObject({ kind: 'passkey', addedBy: 'link', profileId: subject });
      const who = await whoami(both, asBearer(answer.sessionToken));
      expect(who.ok ? who.value : undefined).toMatchObject({
        subject,
        displayName: profile?.displayName,
      });
    });

    test('the finish for a profile subject is not re-decided with its recorded reaction', {
      timeout,
    }, async () => {
      const both = await boot();
      await enrol(both);
      const subject = await subjectOf(both, await signIn(both));
      const { token } = await issueLink(both, { subject });
      const { commandId, input } = await finish(both, token);
      // The inline reaction `linkPasskeyProfile` loads and updates the row its own finish created, and
      // a re-decide does not re-decide that recorded reaction (the core package filed as WP-136 closes
      // the gap): this test turns red when it is closed, and is then made a plain one.
      await expect(
        expectReproduces(both.runtime, { commandId, input, principal: anonymous(both), request }),
      ).rejects.toMatchObject({
        actual: [
          '5 events were recorded and 4 were re-decided',
          '1 recorded reaction decisions were not re-decided',
        ],
      });
    });

    test('the finish for a drawn subject re-decides from its record', { timeout }, async () => {
      const both = await boot();
      const { token } = await issueLink(both);
      const { commandId, input } = await finish(both, token);
      const result = await expectReproduces(both.runtime, {
        commandId,
        input,
        principal: anonymous(both),
        request,
      });
      expect(result.reproduced).toBe(true);
    });
  },
);
