import { testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer, registerByLink } from './support/link-calls.ts';
import {
  configurePasskeys,
  freshHandleNonce,
  registeredPasskey,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)(
  'the isolation of the passkey commands on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('the link issue, the removal, the relying party move and the three finishes open serializable units, and a login, a sign-in start and a rename open none', {
      timeout,
    }, async () => {
      const auth = await bootAuth(kind);
      onTestFinished(() => auth.runtime.stop());
      await configurePasskeys(auth);
      const asked: (string | undefined)[] = [];
      const target = auth.runtime.adapter as { unit: typeof auth.runtime.adapter.unit };
      const inner = target.unit.bind(auth.runtime.adapter);
      target.unit = (namespace, scope, fn, options) => {
        asked.push(options?.isolation);
        return inner(namespace, scope, fn, options);
      };
      /** The isolations the units of one request asked for, defined ones only. */
      const levels = async (
        send: () => Promise<{ ok: boolean }>,
      ): Promise<(string | undefined)[]> => {
        asked.length = 0;
        expect((await send()).ok).toBe(true);
        return asked.filter((level) => level !== undefined);
      };

      await enrol(auth);
      const password = await levels(() => signIn(auth).then(() => ({ ok: true })));
      expect(password).toEqual([]);
      const session = await signIn(auth);
      const headers = asBearer(session.sessionToken);
      const subject = await subjectOf(auth, session);

      // The session finish.
      const started = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const finished = await levels(() =>
        auth.request(
          'auth.finishPasskeyRegistration',
          {
            ceremonyId,
            credential: softAuthenticator('Ed25519').create(options, {
              origin: 'https://acme.example',
            }),
          },
          { headers },
        ),
      );
      expect(finished).toEqual(['serializable']);

      // The link issue, for a drawn subject and for one that holds a passkey already.
      const drawn = await levels(() => issueLink(auth).then(() => ({ ok: true })));
      expect(drawn).toEqual(['serializable']);
      const named = await levels(() =>
        issueLink(auth, { subject, allowExisting: true }).then(() => ({ ok: true })),
      );
      expect(named).toEqual(['serializable']);

      // The link finish.
      const { token } = await issueLink(auth);
      const viaLink = await levels(async () => {
        const done = await registerByLink(auth, token, softAuthenticator('P-256'));
        linkAnswer(done.outcome);
        return done.outcome;
      });
      expect(viaLink).toContain('serializable');

      // The sign-in start opens none, the sign-in finish and the relying party move a serializable one.
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      const startLevels = await levels(() => startSignInCeremony(auth).then(() => ({ ok: true })));
      expect(startLevels).toEqual([]);
      const ceremony = await startSignInCeremony(auth);
      const signedIn = await levels(() =>
        auth.request('auth.signInWithPasskey', {
          ceremonyId: ceremony.ceremonyId,
          credential: device.assert(ceremony.options, { origin: 'https://acme.example' }),
        }),
      );
      expect(signedIn).toEqual(['serializable']);
      const moved = await levels(() =>
        auth.client(testOperator(), 'acme').attempt('auth.setRelyingParty', {
          rpId: 'acme.example',
          name: 'Renamed',
          origins: ['https://acme.example'],
        }),
      );
      expect(moved).toEqual(['serializable']);

      // A rename opens no unit with an isolation; the removal opens a serializable one.
      const credentialId = await registeredPasskey(auth, headers, softAuthenticator('P-256'));
      const renamed = await levels(() =>
        auth.request('auth.credential.rename', { id: credentialId, label: 'Phone' }, { headers }),
      );
      expect(renamed).toEqual([]);
      const removed = await levels(() =>
        auth.request('auth.credential.revoke', { id: credentialId }, { headers }),
      );
      expect(removed).toEqual(['serializable']);
    });
  },
);
