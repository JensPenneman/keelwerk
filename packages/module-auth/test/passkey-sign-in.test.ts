import { deriveSurface } from '@keelwerk/core';
import { erasure } from '@keelwerk/events';
import { describe, expect, onTestFinished, test } from 'vitest';
import {
  asBearer,
  asCookie,
  codeOf,
  enrol,
  grace,
  signIn,
  subjectOf,
  whoami,
} from './support/auth-calls.ts';
import { authErasingApp, bootAuth, type StorageKind } from './support/boot-auth.ts';
import {
  attemptPasskeySignIn,
  bootPasskeys,
  configurePasskeys,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  rowById,
  sealedRows,
  signInState,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { type SoftAlgorithm, softAuthenticator } from './support/soft-authenticator.ts';

/** An unknown credential: the one code, the unauthenticated kind and no details, whatever made it unknown. */
function expectUnknown(outcome: Awaited<ReturnType<typeof passkeySignIn>>): void {
  expect(codeOf(outcome)).toBe('auth.unknown_credential');
  expect(outcome.ok ? undefined : outcome.error.kind).toBe('unauthenticated');
  expect(outcome.ok ? undefined : outcome.error.details).toBeUndefined();
}

describe.each(['memory', 'pglite'] as const)('passkey sign-in on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  test('starts with options that name no account, and signs in with Ed25519, P-256 and RSA-2048', {
    timeout,
  }, async () => {
    const { auth, headers, subject } = await bootPasskeys(kind);
    const started = await startSignInCeremony(auth);
    const options = started.options as Record<string, unknown>;
    expect(Object.keys(options).sort()).toEqual([
      'challenge',
      'rpId',
      'timeout',
      'userVerification',
    ]);
    expect(options).toMatchObject({
      rpId: 'acme.example',
      timeout: 300000,
      userVerification: 'required',
    });
    expect(Buffer.from(String(options.challenge), 'base64url')).toHaveLength(32);

    for (const algorithm of ['Ed25519', 'P-256', 'RSA-2048'] as readonly SoftAlgorithm[]) {
      const device = softAuthenticator(algorithm);
      await registeredPasskey(auth, headers, device);
      const answer = passkeyAnswer(await passkeySignIn(auth, device));
      expect(answer.subject, algorithm).toBe(subject);
      const bearer = await whoami(auth, asBearer(answer.sessionToken));
      expect(bearer.ok ? (bearer.value as { subject: string }).subject : '', algorithm).toBe(
        subject,
      );
      expect((await whoami(auth, asCookie(answer.sessionToken))).ok, algorithm).toBe(true);
    }
  });

  test('accepts the members a browser adds, refuses any other, and ignores what the extensions hold', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const device = softAuthenticator('Ed25519');
    await registeredPasskey(auth, headers, device);
    const origin = 'https://acme.example';
    const send = async (extra: Record<string, unknown>) => {
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const credential = { ...device.assert(options, { origin }), ...extra };
      return auth.request('auth.signInWithPasskey', { ceremonyId, credential });
    };
    expect(
      (
        await send({
          clientExtensionResults: { credProps: { rk: true }, prf: { enabled: true } },
          authenticatorAttachment: 'platform',
        })
      ).ok,
    ).toBe(true);
    expect((await send({ clientExtensionResults: {} })).ok).toBe(true);
    for (const extra of [
      { clientExtensionResults: [] },
      { clientExtensionResults: 'x' },
      { clientExtensionResults: { big: 'x'.repeat(5000) } },
      { authenticatorAttachment: 'x'.repeat(33) },
      { authenticatorAttachment: 3 },
      { somethingElse: true },
    ]) {
      expect(codeOf(await send(extra)), JSON.stringify(extra).slice(0, 40)).toBe('core.validation');
    }
  });

  test('the surface gives the sign-in the cookie hint of login, and no CLI hint', {
    timeout,
  }, async () => {
    const { auth } = await bootPasskeys(kind);
    const { surface } = deriveSurface(auth.runtime.app, auth.runtime.head);
    const hintsOf = (ref: string) => surface.actions.find((action) => action.ref === ref)?.hints;
    expect(hintsOf('auth.signInWithPasskey')?.http).toEqual(hintsOf('auth.login')?.http);
    expect(hintsOf('auth.signInWithPasskey')?.http).toMatchObject({
      cookie: { set: { name: '__Host-keelwerk_session' }, omitFromBody: ['sessionToken'] },
    });
    expect(hintsOf('auth.signInWithPasskey')?.cli).toBeUndefined();
  });

  test('the start gives the same options to every caller, writes no ceremony, and a replay answers again', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    await registeredPasskey(auth, headers, softAuthenticator('Ed25519'));
    await enrol(auth, grace);
    const without = asBearer((await signIn(auth, grace)).sessionToken);
    const starts = [
      await startSignInCeremony(auth),
      await startSignInCeremony(auth, { headers }),
      await startSignInCeremony(auth, { headers: without }),
    ];
    const rest = starts.map(({ options: { challenge, ...others } }) => others);
    expect(rest[1]).toEqual(rest[0]);
    expect(rest[2]).toEqual(rest[0]);
    expect(new Set(starts.map((start) => start.ceremonyId)).size).toBe(3);
    expect(new Set(starts.map((start) => start.options.challenge)).size).toBe(3);

    const commandId = crypto.randomUUID();
    const before = (await sealedRows(auth, 'auth.ceremony')).length;
    const first = await startSignInCeremony(auth, { commandId });
    const again = await startSignInCeremony(auth, { commandId });
    expect(again).toEqual(first);
    expect((await sealedRows(auth, 'auth.ceremony')).length).toBe(before);
  });

  test('a start without a relying party is refused', { timeout }, async () => {
    const auth = await bootAuth(kind);
    onTestFinished(() => auth.runtime.stop());
    expect(codeOf(await auth.request('auth.startPasskeySignIn', {}))).toBe(
      'auth.passkeys_not_configured',
    );
  });

  test('a never-registered id, a revoked passkey and a passkey of another tenant are unknown credentials', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    expectUnknown(await passkeySignIn(auth, softAuthenticator('Ed25519')));

    const revoked = softAuthenticator('P-256');
    const revokedId = await registeredPasskey(auth, headers, revoked);
    expect(passkeyAnswer(await passkeySignIn(auth, revoked)).credentialId).toBe(revokedId);
    expect((await auth.request('auth.credential.revoke', { id: revokedId }, { headers })).ok).toBe(
      true,
    );
    expectUnknown(await passkeySignIn(auth, revoked));

    const acme = softAuthenticator('Ed25519');
    await registeredPasskey(auth, headers, acme);
    await configurePasskeys(auth, 'globex');
    expectUnknown(await passkeySignIn(auth, acme, {}, { tenant: 'globex' }));
  });

  test('the passkey of an erased subject is an unknown credential', { timeout }, async () => {
    const worker = erasure({ pollMs: 3_600_000 });
    const auth = await bootAuth(kind, {}, undefined, undefined, authErasingApp, [worker]);
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    await enrol(auth);
    const session = await signIn(auth);
    const headers = asBearer(session.sessionToken);
    const device = softAuthenticator('Ed25519');
    await registeredPasskey(auth, headers, device);
    expect(passkeyAnswer(await passkeySignIn(auth, device)).subject).toBe(
      await subjectOf(auth, session),
    );
    const erased = await auth.request(
      'core.eraseSubject',
      { subjectId: await subjectOf(auth, session), reason: 'subjectRequest' },
      { headers, commandId: crypto.randomUUID() },
    );
    expect(erased.ok).toBe(true);
    await auth.runtime.drainJobs();
    await worker.pass();
    await auth.runtime.drainJobs();
    expectUnknown(await passkeySignIn(auth, device));
  });

  test('moves the counter, the last use and the backup state', { timeout }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const device = softAuthenticator('P-256');
    const id = await registeredPasskey(auth, headers, device, { flags: 0x5d });
    expect(await rowById(auth, 'auth.credential', id)).toMatchObject({
      signCount: 0,
      backedUp: true,
    });
    auth.clock.advance({ minutes: 1 });
    passkeyAnswer(await passkeySignIn(auth, device, { signCount: 5 }));
    const first = await rowById(auth, 'auth.credential', id);
    expect(first).toMatchObject({ signCount: 5, backedUp: true });
    expect(String(first?.lastUsedAt)).toBe(auth.clock.now().toString());

    // The backed-up flag follows the flag of the last sign-in.
    auth.clock.advance({ minutes: 1 });
    passkeyAnswer(await passkeySignIn(auth, device, { signCount: 6, flags: 0x0d }));
    expect(await rowById(auth, 'auth.credential', id)).toMatchObject({
      signCount: 6,
      backedUp: false,
    });

    // A counter that stays or goes back is refused and writes nothing.
    for (const signCount of [6, 3]) {
      const before = await signInState(auth, id);
      const { ceremonyId, outcome } = await attemptPasskeySignIn(auth, device, {
        signCount,
        flags: 0x0d,
      });
      expect(codeOf(outcome), String(signCount)).toBe('auth.passkey_refused');
      expect(await signInState(auth, id, ceremonyId), String(signCount)).toEqual({
        ...before,
        usedAt: undefined,
      });
    }
    passkeyAnswer(await passkeySignIn(auth, device, { signCount: 7, flags: 0x0d }));
  });

  test('a synced passkey that sends 0 every time signs in again and again', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const device = softAuthenticator('Ed25519');
    const id = await registeredPasskey(auth, headers, device, { flags: 0x5d });
    for (let count = 0; count < 3; count += 1) passkeyAnswer(await passkeySignIn(auth, device));
    expect(await rowById(auth, 'auth.credential', id)).toMatchObject({ signCount: 0 });
  });

  test('a used ceremony is invalid, and two sign-ins of one ceremony give one session', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const device = softAuthenticator('Ed25519');
    const id = await registeredPasskey(auth, headers, device);
    const used = await attemptPasskeySignIn(auth, device);
    expect(used.outcome.ok).toBe(true);
    const sessionsBefore = (await signInState(auth, id)).sessions;
    const { options } = await startSignInCeremony(auth);
    const replay = await auth.request('auth.signInWithPasskey', {
      ceremonyId: used.ceremonyId,
      credential: device.assert(options, { origin: 'https://acme.example' }),
    });
    expect(codeOf(replay)).toBe('auth.ceremony_invalid');
    expect((await signInState(auth, id)).sessions).toBe(sessionsBefore);

    const second = await startSignInCeremony(auth);
    const input = (ceremonyId: string, challenge: string) => ({
      ceremonyId,
      credential: device.assert(
        { rpId: 'acme.example', challenge },
        { origin: 'https://acme.example' },
      ),
    });
    const both = await Promise.all([
      auth.request('auth.signInWithPasskey', input(second.ceremonyId, second.options.challenge)),
      auth.request('auth.signInWithPasskey', input(second.ceremonyId, second.options.challenge)),
    ]);
    expect(both.filter((outcome) => outcome.ok)).toHaveLength(1);
    expect((await signInState(auth, id)).sessions).toBe(sessionsBefore + 1);
  });

  test('a ceremony ends at its expiry, and a registration ceremony does not sign in', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const device = softAuthenticator('Ed25519');
    await registeredPasskey(auth, headers, device);
    const late = await startSignInCeremony(auth);
    auth.clock.advance({ minutes: 5 });
    const expired = await auth.request('auth.signInWithPasskey', {
      ceremonyId: late.ceremonyId,
      credential: device.assert(late.options as never, { origin: 'https://acme.example' }),
    });
    expect(codeOf(expired)).toBe('auth.ceremony_invalid');

    const early = await startSignInCeremony(auth);
    auth.clock.advance({ minutes: 4, seconds: 59, milliseconds: 999 });
    const inTime = await auth.request('auth.signInWithPasskey', {
      ceremonyId: early.ceremonyId,
      credential: device.assert(early.options as never, { origin: 'https://acme.example' }),
    });
    expect(inTime.ok).toBe(true);

    const registration = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: Buffer.alloc(32, 9).toString('base64url') },
      { headers: asBearer((await signIn(auth)).sessionToken) },
    );
    if (!registration.ok) throw registration.error;
    const { ceremonyId, options } = registration.value as {
      ceremonyId: string;
      options: { challenge: string };
    };
    const wrongKind = await auth.request('auth.signInWithPasskey', {
      ceremonyId,
      credential: device.assert(
        { rpId: 'acme.example', challenge: options.challenge },
        { origin: 'https://acme.example' },
      ),
    });
    expect(codeOf(wrongKind)).toBe('auth.ceremony_invalid');
  });
});
