import { defineApp, selfErase } from '@keelwerk/core';
import { erasure } from '@keelwerk/events';
import { auth } from '@keelwerk/module-auth';
import { startTransportRuntime } from '@keelwerk/testing';
import { library } from '@keelwerk/testing/fixtures';
import { httpHost } from '@keelwerk/transport-http';
import { rest } from '@keelwerk/transport-rest';
import { describe, expect, onTestFinished, test } from 'vitest';
import { apiKeys } from '../src/module.generated.ts';
import type { KeysStorage } from './support/boot-api-keys.ts';

const authKeysApp = defineApp({
  id: 'auth-keys',
  modules: [auth, apiKeys, library, rest] as const,
  policies: { add: [selfErase] },
});

// A deny for every user on the REST mount: the general invoke endpoint is judged under `http`.
const noUserOverRest = {
  id: 'app.noUserOverRest',
  module: 'app',
  effect: 'deny',
  principal: 'user',
  subject: { transports: ['rest'] },
  actions: ['*'],
  reason: 'Not over the REST mount.',
  disabled: false,
} as const;
const restDeniedApp = defineApp({
  id: 'auth-keys-rest-denied',
  modules: [auth, apiKeys, library, rest] as const,
  policies: { add: [selfErase, noUserOverRest] },
});

const ada = { identifier: 'ada@example.org', password: 'correct horse battery staple' };
const grace = { identifier: 'grace@example.org', password: 'hopper-cobol-1959-navy' };
const notAccepted = 'The API key was not accepted.';

describe.each(['memory', 'pglite'] as const)(
  'api-keys with module-auth and without module-accounts on %s',
  (kind: KeysStorage) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot(app: typeof authKeysApp | typeof restDeniedApp = authKeysApp) {
      const worker = erasure({ pollMs: 3_600_000 });
      const started = await startTransportRuntime({
        app,
        host: httpHost({ listen: { port: 0 }, trustedProxies: ['127.0.0.1'] }),
        adapter: kind,
        tenants: ['acme'],
        eventWorkers: [worker],
        workers: true,
      });
      onTestFinished(() => started.stop());
      const domain = started.domains.acme;
      if (domain === undefined) throw new Error('The tenant acme is missing.');
      const origin = `https://${domain}`;
      const invoke = async (action: string, input: unknown, token?: string) => {
        const answer = await started.fetch(
          new Request(`${origin}/_keelwerk/v1/invoke`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
            },
            body: JSON.stringify({ action, input }),
          }),
        );
        const body = (await answer.json()) as {
          value?: Record<string, unknown>;
          error?: { kind?: string };
        };
        return {
          status: answer.status,
          value: body.value ?? {},
          error: body.error,
          text: JSON.stringify(body),
        };
      };
      const get = async (path: string, token: string) => {
        const answer = await started.fetch(
          new Request(`${origin}${path}`, { headers: { authorization: `Bearer ${token}` } }),
        );
        await answer.arrayBuffer();
        return answer.status;
      };
      const signIn = async (person: typeof ada): Promise<string> => {
        const up = await invoke('auth.signUp', person);
        if (up.status !== 200) throw new Error(`sign-up answered ${up.status}`);
        const login = await invoke('auth.login', person);
        const token = (login.value as { sessionToken?: string }).sessionToken;
        if (token === undefined) throw new Error(`login answered ${login.text}`);
        return token;
      };
      const makeKey = async (session: string, scopes: readonly string[]) => {
        const made = await invoke('api-keys.create', { label: 'laptop', scopes }, session);
        const { id, key } = made.value as { id?: string; key?: string };
        if (id === undefined || key === undefined) throw new Error(`create answered ${made.text}`);
        return { id, key };
      };
      const keyIds = async (token: string): Promise<string[]> => {
        const listed = await invoke('api-keys.key.query', {}, token);
        return ((listed.value as { items: { id: string }[] }).items ?? []).map((item) => item.id);
      };
      return { started, worker, invoke, get, signIn, makeKey, keyIds };
    }

    test('a person signed in with a password creates, lists only their own and revokes keys over the HTTP host', {
      timeout,
    }, async () => {
      const app = await boot();
      const adaSession = await app.signIn(ada);
      const graceSession = await app.signIn(grace);
      const adaKey = await app.makeKey(adaSession, ['read']);
      const graceKey = await app.makeKey(graceSession, ['read']);
      expect(await app.keyIds(adaSession)).toEqual([adaKey.id]);
      expect(await app.keyIds(graceSession)).toEqual([graceKey.id]);
      expect((await app.invoke('library.book.query', {}, adaKey.key)).status).toBe(200);
      const revoked = await app.invoke('api-keys.key.revoke', { id: adaKey.id }, adaSession);
      expect(revoked.status).toBe(200);
      const refused = await app.invoke('library.book.query', {}, adaKey.key);
      expect(refused.status).toBe(401);
      expect(refused.text).toContain(notAccepted);
      expect((await app.invoke('library.book.query', {}, graceKey.key)).status).toBe(200);
    });

    test('with a deny bound to REST the owner lists, gets and revokes their keys over invoke', {
      timeout,
    }, async () => {
      const app = await boot(restDeniedApp);
      const adaSession = await app.signIn(ada);
      const graceSession = await app.signIn(grace);
      const adaKey = await app.makeKey(adaSession, ['read']);
      expect(await app.keyIds(adaSession)).toEqual([adaKey.id]);
      expect(await app.keyIds(graceSession)).toEqual([]);
      const own = await app.invoke('api-keys.key.get', { ids: [adaKey.id] }, adaSession);
      expect(own.status).toBe(200);
      expect((own.value as { list: { id: string }[] }).list.map((row) => row.id)).toEqual([
        adaKey.id,
      ]);
      const theirs = await app.invoke('api-keys.key.get', { ids: [adaKey.id] }, graceSession);
      expect((theirs.value as { notFound: string[] }).notFound).toEqual([adaKey.id]);
      const stolen = await app.invoke('api-keys.key.revoke', { id: adaKey.id }, graceSession);
      expect(stolen.status).toBe(404);
      expect((await app.invoke('api-keys.key.revoke', { id: adaKey.id }, adaSession)).status).toBe(
        200,
      );
      expect(await app.get('/api/library/books', adaSession)).toBe(403);
    });

    test('the key resolves at the host and reads, and a key creates no key', {
      timeout,
    }, async () => {
      const app = await boot();
      const session = await app.signIn(ada);
      const readKey = await app.makeKey(session, ['read']);
      const writeKey = await app.makeKey(session, ['write']);
      expect((await app.invoke('library.book.query', {}, readKey.key)).status).toBe(200);
      for (const key of [readKey.key, writeKey.key]) {
        const created = await app.invoke(
          'api-keys.create',
          { label: 'child', scopes: ['read'] },
          key,
        );
        expect(created.error?.kind).toBe('forbidden');
      }
      expect(await app.keyIds(session)).toHaveLength(2);
    });

    test("erasing the person ends their keys and leaves another person's", {
      timeout,
    }, async () => {
      const app = await boot();
      const adaSession = await app.signIn(ada);
      const graceSession = await app.signIn(grace);
      const adaKey = await app.makeKey(adaSession, ['read']);
      const graceKey = await app.makeKey(graceSession, ['read']);
      expect((await app.invoke('library.book.query', {}, adaKey.key)).status).toBe(200);
      expect(await app.get('/api/library/books', adaKey.key)).toBe(200);
      const who = await app.invoke('auth.whoami', {}, adaSession);
      const subjectId = (who.value as { subject?: string }).subject;
      if (subjectId === undefined) throw new Error(`whoami answered ${who.text}`);
      const erased = await app.invoke(
        'core.eraseSubject',
        { subjectId, reason: 'subjectRequest' },
        adaSession,
      );
      expect(erased.status, erased.text).toBeLessThan(300);
      await app.started.drainJobs();
      await app.worker.pass();
      await app.started.drainJobs();
      expect((await app.invoke('library.book.query', {}, adaKey.key)).status).toBe(401);
      expect(await app.get('/api/library/books', adaKey.key)).toBe(401);
      expect((await app.invoke('library.book.query', {}, graceKey.key)).status).toBe(200);
      expect(await app.get('/api/library/books', graceKey.key)).toBe(200);
    });

    // The host resolves every request under `http` (transport-http/src/fill-carrier.ts:49) before the
    // REST mount names `rest`; the README says so, and a host fix is a later work package.
    test('over the HTTP host a key bound to transport:rest is refused on the REST mount, and one bound to transport:http works on every mount', {
      timeout,
    }, async () => {
      const app = await boot();
      const session = await app.signIn(ada);
      const restKey = await app.makeKey(session, ['read', 'transport:rest']);
      const httpKey = await app.makeKey(session, ['read', 'transport:http']);
      expect(await app.get('/api/library/books', restKey.key)).toBe(401);
      expect(await app.get('/api/library/books', httpKey.key)).toBe(200);
      expect((await app.invoke('library.book.query', {}, httpKey.key)).status).toBe(200);
    });
  },
);
