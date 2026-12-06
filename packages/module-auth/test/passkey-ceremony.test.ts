import { describe, expect, onTestFinished, test } from 'vitest';
import { ada, asBearer, codeOf, enrol, grace, signIn } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)('passkey ceremonies on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(): Promise<{ auth: BootedAuth; headers: Record<string, string> }> {
    const auth = await bootAuth(kind);
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    await configurePasskeys(auth, 'globex');
    await enrol(auth);
    return { auth, headers: asBearer((await signIn(auth)).sessionToken) };
  }

  const passkeys = async (auth: BootedAuth): Promise<number> => {
    const descriptor = auth.runtime.app.registry.entities.get('auth.credential')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.credential');
    const rows = await auth.inUnit(
      async (unit) =>
        (await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })).rows,
      { sealed: true },
    );
    return rows.filter((row) => row.kind === 'passkey').length;
  };

  async function start(
    auth: BootedAuth,
    headers: Record<string, string>,
    tenant: 'acme' | 'globex' = 'acme',
  ) {
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers, tenant },
    );
    if (!started.ok) throw started.error;
    return started.value as { ceremonyId: string; options: { challenge: string } };
  }

  const finish = (
    auth: BootedAuth,
    headers: Record<string, string>,
    ceremonyId: string,
    credential: unknown,
    extra: Record<string, unknown> = {},
    tenant: 'acme' | 'globex' = 'acme',
  ) =>
    auth.request(
      'auth.finishPasskeyRegistration',
      { ceremonyId, credential, ...extra },
      { headers, tenant },
    );

  test('refuses an origin outside the list and one of the other tenant', { timeout }, async () => {
    const { auth, headers } = await boot();
    for (const origin of [
      'https://evil.example',
      'https://globex.example',
      'https://acme.example.evil.example',
    ]) {
      const done = await registerPasskey(auth, headers, softAuthenticator('P-256'), { origin });
      expect(codeOf(done), origin).toBe('auth.passkey_refused');
    }
    expect(await passkeys(auth)).toBe(0);
  });

  test('refuses a used ceremony, and two finishes sent together give one credential', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot();
    const device = softAuthenticator('Ed25519');
    const first = await start(auth, headers);
    const credential = device.create(first.options, { origin: 'https://acme.example' });
    expect((await finish(auth, headers, first.ceremonyId, credential)).ok).toBe(true);
    expect(codeOf(await finish(auth, headers, first.ceremonyId, credential))).toBe(
      'auth.ceremony_invalid',
    );
    expect(await passkeys(auth)).toBe(1);
    const second = await start(auth, headers);
    const other = softAuthenticator('P-256').create(second.options, {
      origin: 'https://acme.example',
    });
    const both = await Promise.all([
      finish(auth, headers, second.ceremonyId, other),
      finish(auth, headers, second.ceremonyId, other),
    ]);
    expect(both.filter((done) => done.ok)).toHaveLength(1);
    expect(both.filter((done) => !done.ok).map(codeOf)).toEqual(['auth.ceremony_invalid']);
    expect(await passkeys(auth)).toBe(2);
  });

  test('stores no name for a passkey and refuses a finish that carries a label', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot();
    const ceremony = await start(auth, headers);
    const credential = softAuthenticator('Ed25519').create(ceremony.options, {
      origin: 'https://acme.example',
    });
    const named = await finish(auth, headers, ceremony.ceremonyId, credential, {
      label: "Ada's pocket phone",
    });
    expect(codeOf(named)).toBe('core.validation');
    expect(await passkeys(auth)).toBe(0);
    expect((await finish(auth, headers, ceremony.ceremonyId, credential)).ok).toBe(true);
    const descriptor = auth.runtime.app.registry.entities.get('auth.credential')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.credential');
    const rows = await auth.inUnit(
      async (unit) =>
        (await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })).rows,
      { sealed: true },
    );
    const stored = rows.filter((row) => row.kind === 'passkey');
    expect(stored).toHaveLength(1);
    expect(stored[0]?.label ?? undefined).toBeUndefined();
  });

  test('refuses at expiresAt and accepts one millisecond before', { timeout }, async () => {
    const { auth, headers } = await boot();
    const late = await start(auth, headers);
    const early = await start(auth, headers);
    const lateCredential = softAuthenticator('P-256').create(late.options, {
      origin: 'https://acme.example',
    });
    const earlyCredential = softAuthenticator('P-256').create(early.options, {
      origin: 'https://acme.example',
    });
    auth.clock.advance({ minutes: 4, seconds: 59, milliseconds: 999 });
    expect((await finish(auth, headers, early.ceremonyId, earlyCredential)).ok).toBe(true);
    auth.clock.advance({ milliseconds: 1 });
    expect(codeOf(await finish(auth, headers, late.ceremonyId, lateCredential))).toBe(
      'auth.ceremony_invalid',
    );
    expect(await passkeys(auth)).toBe(1);
  });

  test('refuses a ceremony of another subject, of the other tenant and of kind signIn', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot();
    await enrol(auth, grace);
    const graceHeaders = asBearer((await signIn(auth, grace)).sessionToken);
    const mine = await start(auth, headers);
    const credential = softAuthenticator('P-256').create(mine.options, {
      origin: 'https://acme.example',
    });
    expect(codeOf(await finish(auth, graceHeaders, mine.ceremonyId, credential))).toBe(
      'auth.ceremony_invalid',
    );
    await enrol(auth, ada, 'globex');
    const globexHeaders = asBearer((await signIn(auth, ada, 'globex')).sessionToken);
    const theirs = await start(auth, globexHeaders, 'globex');
    const foreign = softAuthenticator('P-256').create(theirs.options, {
      origin: 'https://globex.example',
    });
    expect(codeOf(await finish(auth, headers, theirs.ceremonyId, foreign))).toBe(
      'auth.ceremony_invalid',
    );
    const descriptor = auth.runtime.app.registry.entities.get('auth.ceremony')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.ceremony');
    const signInId = crypto.randomUUID();
    await auth.inUnit(
      async (unit) => {
        const row = (
          await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })
        ).rows.find((candidate) => candidate.id === mine.ceremonyId);
        if (row === undefined) throw new Error('no ceremony');
        await unit.rows.insert(descriptor, [{ ...row, id: signInId, kind: 'signIn', version: 0 }]);
      },
      { sealed: true },
    );
    expect(codeOf(await finish(auth, headers, signInId, credential))).toBe('auth.ceremony_invalid');
    expect(await passkeys(auth)).toBe(0);
  });

  test('a refused finish burns its ceremony', { timeout }, async () => {
    const { auth, headers } = await boot();
    const device = softAuthenticator('Ed25519');
    const ceremony = await start(auth, headers);
    const bad = device.create(ceremony.options, { origin: 'https://evil.example' });
    const good = device.create(ceremony.options, { origin: 'https://acme.example' });
    expect(codeOf(await finish(auth, headers, ceremony.ceremonyId, bad))).toBe(
      'auth.passkey_refused',
    );
    expect(codeOf(await finish(auth, headers, ceremony.ceremonyId, good))).toBe(
      'core.rate_limited',
    );
    expect(await passkeys(auth)).toBe(0);
  });

  test('a refused finish burns its ceremony under every spelling of the id', {
    timeout,
  }, async () => {
    const { auth, headers } = await boot();
    const device = softAuthenticator('Ed25519');
    const ceremony = await start(auth, headers);
    const bad = device.create(ceremony.options, { origin: 'https://evil.example' });
    const good = device.create(ceremony.options, { origin: 'https://acme.example' });
    expect(ceremony.ceremonyId).toMatch(/[a-f]/);
    expect(codeOf(await finish(auth, headers, ceremony.ceremonyId, bad))).toBe(
      'auth.passkey_refused',
    );
    expect(codeOf(await finish(auth, headers, ceremony.ceremonyId.toUpperCase(), good))).toBe(
      'core.rate_limited',
    );
    expect(await passkeys(auth)).toBe(0);
  });

  test('refuses a credential id registered before, also a revoked one, and the 26th live passkey', {
    timeout: timeout * 3,
  }, async () => {
    const { auth, headers } = await boot();
    const first = softAuthenticator('Ed25519');
    const done = await registerPasskey(auth, headers, first);
    if (!done.ok) throw done.error;
    const again = await registerPasskey(auth, headers, softAuthenticator('P-256'), {
      credentialId: first.credentialId,
    });
    expect(codeOf(again)).toBe('auth.passkey_refused');
    const revoked = await auth.request(
      'auth.credential.revoke',
      { id: (done.value as { credentialId: string }).credentialId },
      { headers },
    );
    expect(revoked.ok).toBe(true);
    const afterRevoke = await registerPasskey(auth, headers, softAuthenticator('P-256'), {
      credentialId: first.credentialId,
    });
    expect(codeOf(afterRevoke)).toBe('auth.passkey_refused');
    expect(await passkeys(auth)).toBe(1);
    for (let count = 0; count < 24; count += 1) {
      expect((await registerPasskey(auth, headers, softAuthenticator('Ed25519'))).ok).toBe(true);
    }
    const winner = await start(auth, headers);
    const loser = await start(auth, headers);
    const make = (ceremony: { options: { challenge: string } }) =>
      softAuthenticator('Ed25519').create(ceremony.options, { origin: 'https://acme.example' });
    expect((await finish(auth, headers, winner.ceremonyId, make(winner))).ok).toBe(true);
    expect(codeOf(await finish(auth, headers, loser.ceremonyId, make(loser)))).toBe(
      'auth.too_many_records',
    );
    expect(
      codeOf(
        await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce: freshHandleNonce() },
          { headers },
        ),
      ),
    ).toBe('auth.too_many_records');
  });
});
