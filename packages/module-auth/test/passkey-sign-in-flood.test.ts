import { describe, expect, test } from 'vitest';
import { asBearer, codeOf, enrol, type Person, signIn } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import { issueLink } from './support/link-calls.ts';
import {
  attemptPasskeySignIn,
  bootPasskeys,
  freshHandleNonce,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  sealedRows,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

type Booted = Awaited<ReturnType<typeof bootPasskeys>>;

const signInRows = async (auth: Booted['auth']) =>
  (await sealedRows(auth, 'auth.ceremony')).filter((row) => row.kind === 'signIn');

describe.each(['memory', 'pglite'] as const)(
  'passkey sign-in under a flood on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 120_000 : 20_000;

    test('fifty addresses start twice each under a tenant limit of one, and a fresh address then signs in', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind, {
        ceremonyStartsPerMinute: 1,
        addressAttemptsPerMinute: 2,
      });
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      for (let address = 1; address <= 50; address += 1) {
        for (let again = 0; again < 2; again += 1) {
          const started = await auth.request(
            'auth.startPasskeySignIn',
            {},
            { address: `198.51.100.${address}` },
          );
          expect(started.ok, `${address}/${again}`).toBe(true);
        }
      }
      expect(await signInRows(auth)).toEqual([]);
      const outcome = await passkeySignIn(auth, device, {}, { address: '203.0.113.200' });
      expect(passkeyAnswer(outcome).sessionToken).toBeTruthy();
      const rows = await signInRows(auth);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.usedAt).toBeDefined();
    });

    test('a hundred starts from one address: ten pass, ninety are limited, and others still sign in and register', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('P-256');
      await registeredPasskey(auth, headers, device);
      const outcomes = [];
      for (let index = 0; index < 100; index += 1) {
        outcomes.push(await auth.request('auth.startPasskeySignIn', {}, { address: '192.0.2.77' }));
      }
      expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(10);
      const limited = outcomes.filter((outcome) => !outcome.ok);
      expect(limited).toHaveLength(90);
      for (const outcome of limited) {
        expect(codeOf(outcome)).toBe('core.rate_limited');
        expect(outcome.ok ? 0 : outcome.error.retryAfter).toBeGreaterThan(0);
      }
      expect(
        passkeyAnswer(await passkeySignIn(auth, device, {}, { address: '192.0.2.78' })).subject,
      ).toBeTruthy();
      const started = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      expect(started.ok).toBe(true);
    });

    test('four people behind one address sign in within one minute', { timeout }, async () => {
      const { auth } = await bootPasskeys(kind);
      const people: Person[] = ['one', 'two', 'three', 'four'].map((name) => ({
        identifier: `${name}@example.org`,
        password: `a long enough password for ${name}`,
      }));
      const devices = people.map(() => softAuthenticator('Ed25519'));
      for (const [index, person] of people.entries()) {
        await enrol(auth, person);
        const own = asBearer((await signIn(auth, person)).sessionToken);
        await registeredPasskey(auth, own, devices[index] ?? softAuthenticator('Ed25519'));
      }
      const subjects = new Set<string>();
      for (const device of devices) {
        const answer = passkeyAnswer(
          await passkeySignIn(auth, device, {}, { address: '192.0.2.50' }),
        );
        expect(answer.sessionToken).toBeTruthy();
        subjects.add(answer.subject);
      }
      expect(subjects.size).toBe(4);
    });

    test('twenty refused finishes naming one passkey leave its owner able to sign in', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind);
      const device = softAuthenticator('Ed25519');
      await registeredPasskey(auth, headers, device);
      for (let address = 1; address <= 20; address += 1) {
        const { outcome } = await attemptPasskeySignIn(
          auth,
          device,
          { flipSignature: true },
          { address: `198.51.100.${address}` },
        );
        expect(codeOf(outcome), String(address)).toBe('auth.passkey_refused');
      }
      const answer = passkeyAnswer(
        await passkeySignIn(auth, device, {}, { address: '203.0.113.9' }),
      );
      expect(answer.sessionToken).toBeTruthy();
    });

    test('anonymous registration starts and forged link starts pay no tenant token', {
      timeout,
    }, async () => {
      const { auth, headers } = await bootPasskeys(kind, { ceremonyStartsPerMinute: 1 });
      for (let address = 1; address <= 20; address += 1) {
        const registration = await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { address: `198.51.100.${address}` },
        );
        expect(codeOf(registration), `registration ${address}`).not.toBe('core.rate_limited');
        expect(registration.ok).toBe(false);
        const link = await auth.request(
          'auth.startLinkRegistration',
          { token: `pkl_garbage${address}_secret`, handleNonce: freshHandleNonce() },
          { address: `198.51.101.${address}` },
        );
        expect(codeOf(link), `link ${address}`).not.toBe('core.rate_limited');
        expect(link.ok).toBe(false);
      }
      const register = () =>
        auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        );
      expect((await register()).ok).toBe(true);
      const { token } = await issueLink(auth);
      const linked = await auth.request(
        'auth.startLinkRegistration',
        { token, handleNonce: freshHandleNonce() },
        {},
      );
      expect(linked.ok).toBe(true);
      expect(codeOf(await register())).toBe('core.rate_limited');
    });
  },
);
