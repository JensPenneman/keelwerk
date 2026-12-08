import { testOperator, testPrincipal } from '@keelwerk/testing';
import { describe, expect, test } from 'vitest';
import { asBearer, codeOf, enrol, grace, signIn, subjectOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  configurePasskeys,
  passkeySignIn,
  registerPasskey,
  sealedRows,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

interface Listed {
  readonly passkeys: readonly Readonly<Record<string, unknown>>[];
}

describe.each(['memory', 'pglite'] as const)('the passkey list on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  test('lists the live passkeys of the caller, oldest first, with exactly the members of the list', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const first = softAuthenticator('Ed25519');
    const second = softAuthenticator('P-256');
    const ids: string[] = [];
    for (const [device, overrides] of [
      [first, {}],
      [second, { flags: 0x5d, transports: ['internal', 'usb'] }],
    ] as const) {
      const done = await registerPasskey(auth, headers, device, overrides);
      if (!done.ok) throw done.error;
      ids.push((done.value as { credentialId: string }).credentialId);
      auth.clock.advance({ seconds: 1 });
    }
    const rows = await sealedRows(auth, 'auth.credential');
    const created = (id: string) => rows.find((row) => row.id === id)?.createdAt;
    const listed = await auth.request('auth.listPasskeys', {}, { headers });
    if (!listed.ok) throw listed.error;
    const { passkeys } = listed.value as Listed;
    expect(passkeys.map((passkey) => passkey.credentialId)).toEqual(ids);
    expect(passkeys[0]).toEqual({
      credentialId: ids[0],
      rpId: 'acme.example',
      aaguid: expect.stringMatching(/^[0-9a-f-]{36}$/),
      backupEligible: false,
      backedUp: false,
      deviceType: 'singleDevice',
      transports: [],
      addedBy: 'session',
      createdAt: created(ids[0] ?? ''),
    });
    expect(passkeys[1]).toMatchObject({
      credentialId: ids[1],
      backupEligible: true,
      backedUp: true,
      deviceType: 'multiDevice',
      transports: ['internal', 'usb'],
    });
    // A member without a value is absent, in process as on the wire.
    for (const passkey of passkeys) {
      const members = Object.keys(passkey);
      expect(members).not.toContain('label');
      expect(members).not.toContain('lastUsedAt');
      for (const hidden of ['passkeyId', 'publicKey', 'userHandle', 'signCount', 'algorithm']) {
        expect(members, hidden).not.toContain(hidden);
      }
    }

    // The first sign-in sets lastUsedAt to the clock's now.
    auth.clock.advance({ minutes: 1 });
    const signed = await passkeySignIn(auth, second);
    if (!signed.ok) throw signed.error;
    const again = await auth.request('auth.listPasskeys', {}, { headers });
    const after = again.ok ? (again.value as Listed).passkeys : [];
    expect(String(after[1]?.lastUsedAt)).toBe(auth.clock.now().toString());
    expect(after[0]?.lastUsedAt).toBeUndefined();
  });

  test('never lists a password credential, another subject, another tenant or a revoked passkey', {
    timeout,
  }, async () => {
    const { auth, headers } = await bootPasskeys(kind);
    const mine = softAuthenticator('Ed25519');
    const gone = softAuthenticator('P-256');
    const done = await registerPasskey(auth, headers, mine);
    const revoked = await registerPasskey(auth, headers, gone);
    if (!done.ok || !revoked.ok) throw new Error('registration');
    await enrol(auth, grace);
    const hers = asBearer((await signIn(auth, grace)).sessionToken);
    expect((await registerPasskey(auth, hers, softAuthenticator('Ed25519'))).ok).toBe(true);
    await configurePasskeys(auth, 'globex');
    await enrol(auth, undefined, 'globex');
    const globexHeaders = asBearer((await signIn(auth, undefined, 'globex')).sessionToken);
    expect(
      (await registerPasskey(auth, globexHeaders, softAuthenticator('Ed25519'), {}, 'globex')).ok,
    ).toBe(true);
    const goneId = (revoked.value as { credentialId: string }).credentialId;
    expect((await auth.request('auth.credential.revoke', { id: goneId }, { headers })).ok).toBe(
      true,
    );
    const listed = await auth.request('auth.listPasskeys', {}, { headers });
    if (!listed.ok) throw listed.error;
    expect((listed.value as Listed).passkeys.map((passkey) => passkey.credentialId)).toEqual([
      (done.value as { credentialId: string }).credentialId,
    ]);
  });

  test('refuses an anonymous caller, another resolver and an operator, and writes nothing', {
    timeout,
  }, async () => {
    const { auth, headers, session } = await bootPasskeys(kind);
    const before = JSON.stringify([
      await sealedRows(auth, 'auth.credential'),
      await sealedRows(auth, 'auth.session'),
    ]);
    expect(codeOf(await auth.request('auth.listPasskeys', {}))).toBeDefined();
    expect((await auth.request('auth.listPasskeys', {})).ok).toBe(false);
    const other = auth.client(testPrincipal(await subjectOf(auth, session)));
    expect((await other.attempt('auth.listPasskeys', {})).ok).toBe(false);
    expect((await auth.client(testOperator()).attempt('auth.listPasskeys', {})).ok).toBe(false);
    expect(
      JSON.stringify([
        await sealedRows(auth, 'auth.credential'),
        await sealedRows(auth, 'auth.session'),
      ]),
    ).toBe(before);
    expect((await auth.request('auth.listPasskeys', {}, { headers })).ok).toBe(true);
  });
});
