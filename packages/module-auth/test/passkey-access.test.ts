import { testOperator, testPrincipal } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, grace, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)('passkey access on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(config: Readonly<Record<string, unknown>> = {}, configure = true) {
    const auth: BootedAuth = await bootAuth(kind, config);
    onTestFinished(() => auth.runtime.stop());
    if (configure) await configurePasskeys(auth);
    await enrol(auth);
    const session = await signIn(auth);
    return { auth, session, headers: asBearer(session.sessionToken) };
  }

  const count = async (auth: BootedAuth, entity: string): Promise<number> => {
    const descriptor = auth.runtime.app.registry.entities.get(entity)?.descriptor;
    if (descriptor === undefined) throw new Error(`no ${entity}`);
    return auth.inUnit(
      async (unit) => (await unit.rows.find(descriptor, { select: ['id'] })).rows.length,
      {
        sealed: true,
      },
    );
  };

  const credentialInput = {
    id: 'AAAA',
    rawId: 'AAAA',
    type: 'public-key',
    // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
    response: { clientDataJSON: 'AAAA', attestationObject: 'AAAA' },
  };

  test('refuses anonymous, another resolver and an operator both actions, and writes nothing', {
    timeout,
  }, async () => {
    const { auth, session } = await boot();
    const subject = await subjectOf(auth, session);
    const someone = auth.client(testPrincipal(subject));
    const operator = auth.client(testOperator());
    const ceremonyId = crypto.randomUUID();
    const calls: readonly [string, unknown][] = [
      ['auth.startPasskeyRegistration', { handleNonce: freshHandleNonce() }],
      ['auth.finishPasskeyRegistration', { ceremonyId, credential: credentialInput }],
    ];
    for (const [action, input] of calls) {
      expect(['core.unauthenticated', 'core.forbidden'], action).toContain(
        codeOf(await auth.request(action, input)),
      );
      expect(
        codeOf(await auth.request(action, input, { headers: { authorization: 'Bearer nope' } })),
      ).toBe('core.unauthenticated');
      const other = await someone.attempt(action as never, input as never);
      expect(other.ok ? undefined : other.error.code, action).toBe('core.forbidden');
      const operated = await operator.attempt(action as never, input as never);
      expect(operated.ok, action).toBe(false);
    }
    expect(await count(auth, 'auth.ceremony')).toBe(0);
    expect(await count(auth, 'auth.relyingParty')).toBe(1);
  });

  test('asks a session older than ten minutes to reauthenticate and lets one exactly ten minutes old start', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot();
    auth.clock.advance({ minutes: 10 });
    expect(
      (
        await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        )
      ).ok,
    ).toBe(true);
    expect(await count(auth, 'auth.ceremony')).toBe(1);
    auth.clock.advance({ milliseconds: 1 });
    expect(
      codeOf(
        await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        ),
      ),
    ).toBe('auth.reauthentication_required');
    expect(await count(auth, 'auth.ceremony')).toBe(1);
  });

  test('refuses every start without a relying party', { timeout }, async () => {
    const { auth, headers } = await boot({}, false);
    expect(
      codeOf(
        await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        ),
      ),
    ).toBe('auth.passkeys_not_configured');
    await configurePasskeys(auth, 'globex');
    expect(
      codeOf(
        await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        ),
      ),
    ).toBe('auth.passkeys_not_configured');
    expect(await count(auth, 'auth.ceremony')).toBe(0);
  });

  test('setRelyingParty refuses a non-operator and each bad input, and a second call replaces the first', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot({}, false);
    const good = { rpId: 'acme.example', name: 'Acme', origins: ['https://acme.example'] };
    expect(codeOf(await auth.request('auth.setRelyingParty', good, { headers }))).toBe(
      'core.forbidden',
    );
    const operator = auth.client(testOperator());
    const bad: readonly [string, Record<string, unknown>][] = [
      ['an origin outside the rpId', { origins: ['https://other.example'] }],
      ['an origin with a path', { origins: ['https://acme.example/login'] }],
      ['an origin with a trailing slash', { origins: ['https://acme.example/'] }],
      ['an http origin', { origins: ['http://acme.example'] }],
      ['an origin that is no origin', { origins: ['acme.example'] }],
      ['an upper-case origin', { origins: ['https://Acme.example'] }],
      [
        'nine origins',
        { origins: Array.from({ length: 9 }, (_, at) => `https://a${at}.acme.example`) },
      ],
      ['no origin', { origins: [] }],
      ['an IP rpId', { rpId: '127.0.0.1', origins: ['https://127.0.0.1'] }],
      ['an upper-case rpId', { rpId: 'Acme.example' }],
      ['an rpId with a port', { rpId: 'acme.example:8443' }],
    ];
    for (const [name, change] of bad) {
      const refused = await operator.attempt('auth.setRelyingParty', {
        ...good,
        ...change,
      } as never);
      expect(refused.ok ? undefined : refused.error.code, name).toBe('core.validation');
    }
    expect(await count(auth, 'auth.relyingParty')).toBe(0);
    const subdomains = {
      ...good,
      origins: ['https://acme.example', 'https://app.acme.example:8443'],
    };
    expect((await operator.attempt('auth.setRelyingParty', subdomains)).ok).toBe(true);
    const local = {
      rpId: 'localhost',
      name: 'Local',
      origins: ['http://localhost:3000', 'https://localhost'],
    };
    expect((await operator.attempt('auth.setRelyingParty', local)).ok).toBe(true);
    expect(await count(auth, 'auth.relyingParty')).toBe(1);
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    expect(started.ok && (started.value as { options: { rp: unknown } }).options.rp).toEqual({
      id: 'localhost',
      name: 'Local',
    });
  });

  test('a ceremony started before the relying party changed is refused', { timeout }, async () => {
    const { auth, headers } = await boot();
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    if (!started.ok) throw started.error;
    const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
    const moved = await auth.client(testOperator()).attempt('auth.setRelyingParty', {
      rpId: 'moved.example',
      name: 'Moved',
      origins: ['https://moved.example'],
    });
    expect(moved.ok).toBe(true);
    const credential = softAuthenticator('P-256').create(options, {
      origin: 'https://moved.example',
    });
    expect(
      codeOf(
        await auth.request(
          'auth.finishPasskeyRegistration',
          { ceremonyId, credential },
          { headers },
        ),
      ),
    ).toBe('auth.ceremony_invalid');
  });

  test('limits starts per address and per tenant', { timeout }, async () => {
    const { auth, headers } = await boot({ ceremonyStartsPerMinute: 3 });
    const startAt = (address: string, tenant: 'acme' | 'globex' = 'acme', as = headers) =>
      auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers: as, address, tenant },
      );
    for (const address of ['203.0.113.1', '203.0.113.2', '203.0.113.3']) {
      expect((await startAt(address)).ok, address).toBe(true);
    }
    expect(codeOf(await startAt('203.0.113.4'))).toBe('core.rate_limited');
    await configurePasskeys(auth, 'globex');
    await enrol(auth, grace, 'globex');
    const globex = asBearer((await signIn(auth, grace, 'globex')).sessionToken);
    expect((await startAt('203.0.113.4', 'globex', globex)).ok).toBe(true);
  });

  test('limits starts per address', { timeout }, async () => {
    const { auth, headers } = await boot();
    const startAt = (address: string) =>
      auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers, address },
      );
    for (let index = 0; index < 10; index += 1) {
      expect((await startAt('203.0.113.7')).ok, `start ${index + 1}`).toBe(true);
    }
    expect(codeOf(await startAt('203.0.113.7'))).toBe('core.rate_limited');
    expect((await startAt('203.0.113.8')).ok).toBe(true);
    const device = softAuthenticator('P-256');
    expect((await registerPasskey(auth, headers, device)).ok).toBe(true);
  });
});
