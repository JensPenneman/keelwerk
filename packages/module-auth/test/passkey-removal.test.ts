import { testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer, registerByLink } from './support/link-calls.ts';
import {
  configurePasskeys,
  passkeyAnswer,
  passkeySignIn,
  registeredPasskey,
  sealedRows,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)('removing a passkey on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot() {
    const auth = await bootAuth(kind);
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    return auth;
  }

  const revoke = (auth: BootedAuth, id: string, token: string) =>
    auth.request('auth.credential.revoke', { id }, { headers: asBearer(token) });
  const whoamiCode = async (auth: BootedAuth, token: string) =>
    codeOf(await auth.request('auth.whoami', {}, { headers: asBearer(token) }));
  const eventCount = async (auth: BootedAuth) =>
    (await auth.inUnit((unit) => unit.events.readAll(null, { limit: 5000 }))).events.length;
  const live = async (auth: BootedAuth) =>
    (await sealedRows(auth, 'auth.credential')).filter(
      (row) => row.kind === 'passkey' && row.revokedAt === undefined,
    );

  test('removes a passkey while a password stays, ends its sessions and refuses its next sign-in', {
    timeout,
  }, async () => {
    const auth = await boot();
    const passwordCredential = await enrol(auth);
    const password = await signIn(auth);
    const device = softAuthenticator('Ed25519');
    const credentialId = await registeredPasskey(auth, asBearer(password.sessionToken), device);
    const viaPasskey = passkeyAnswer(await passkeySignIn(auth, device));
    expect(await whoamiCode(auth, viaPasskey.sessionToken)).toBeUndefined();

    // The caller removes the passkey its own session was opened with.
    expect((await revoke(auth, credentialId, viaPasskey.sessionToken)).ok).toBe(true);
    expect(await whoamiCode(auth, viaPasskey.sessionToken)).toBe('core.unauthenticated');
    expect(await whoamiCode(auth, password.sessionToken)).toBeUndefined();
    expect(await live(auth)).toEqual([]);
    expect(codeOf(await passkeySignIn(auth, device))).toBe('auth.unknown_credential');
    const rows = await sealedRows(auth, 'auth.credential');
    expect(rows.find((row) => row.id === passwordCredential)?.revokedAt).toBeUndefined();
  });

  test('removes a passkey while another passkey stays, and never the last way to sign in', {
    timeout,
  }, async () => {
    const auth = await boot();
    const { token, subject } = await issueLink(auth);
    const first = softAuthenticator('Ed25519');
    const opened = linkAnswer((await registerByLink(auth, token, first)).outcome);
    const second = softAuthenticator('P-256');
    const secondId = await registeredPasskey(auth, asBearer(opened.sessionToken), second);
    expect((await revoke(auth, opened.credentialId, opened.sessionToken)).ok).toBe(true);
    expect(await whoamiCode(auth, opened.sessionToken)).toBe('core.unauthenticated');

    const last = passkeyAnswer(await passkeySignIn(auth, second));
    expect(last.subject).toBe(subject);
    const before = {
      events: await eventCount(auth),
      rows: await sealedRows(auth, 'auth.credential'),
    };
    expect(codeOf(await revoke(auth, secondId, last.sessionToken))).toBe('auth.last_credential');
    expect(await eventCount(auth)).toBe(before.events);
    expect(await sealedRows(auth, 'auth.credential')).toEqual(before.rows);
    expect(await live(auth)).toHaveLength(1);
    expect(await whoamiCode(auth, last.sessionToken)).toBeUndefined();
  });

  test('counts a passkey of the old relying party as no way in once the tenant has moved', {
    timeout,
  }, async () => {
    const auth = await boot();
    const { token, subject } = await issueLink(auth);
    linkAnswer((await registerByLink(auth, token, softAuthenticator('Ed25519'))).outcome);
    const moved = await auth.client(testOperator(), 'acme').attempt('auth.setRelyingParty', {
      rpId: 'login.acme.example',
      name: 'The acme tenant',
      origins: ['https://login.acme.example'],
      abandonPasskeys: true,
    });
    expect(moved.ok).toBe(true);
    const again = await issueLink(auth, { subject, allowExisting: true });
    const opened = linkAnswer(
      (
        await registerByLink(auth, again.token, softAuthenticator('P-256'), {
          origin: 'https://login.acme.example',
        })
      ).outcome,
    );
    const before = await live(auth);
    expect(before).toHaveLength(2);
    expect(codeOf(await revoke(auth, opened.credentialId, opened.sessionToken))).toBe(
      'auth.last_credential',
    );
    expect(await live(auth)).toEqual(before);
    expect(await whoamiCode(auth, opened.sessionToken)).toBeUndefined();
  });

  test('a password-only subject revokes its password as before, with no recent sign-in', {
    timeout,
  }, async () => {
    const auth = await boot();
    const credentialId = await enrol(auth);
    const session = await signIn(auth);
    auth.clock.advance({ minutes: 11 });
    expect((await revoke(auth, credentialId, session.sessionToken)).ok).toBe(true);
    const row = (await sealedRows(auth, 'auth.credential')).find((one) => one.id === credentialId);
    expect(row?.revokedAt).toBeDefined();
  });

  test('a session older than the reauthentication window cannot remove a passkey until a new passkey sign-in', {
    timeout,
  }, async () => {
    const auth = await boot();
    const passwordCredential = await enrol(auth);
    const password = await signIn(auth);
    const subject = await subjectOf(auth, password);
    const a = softAuthenticator('Ed25519');
    const b = softAuthenticator('P-256');
    const aId = await registeredPasskey(auth, asBearer(password.sessionToken), a);
    await registeredPasskey(auth, asBearer(password.sessionToken), b);

    auth.clock.advance({ minutes: 10 });
    expect(
      (await revoke(auth, aId, password.sessionToken)).ok,
      'exactly ten minutes old still counts',
    ).toBe(true);
    const cId = await registeredPasskey(
      auth,
      asBearer(passkeyAnswer(await passkeySignIn(auth, b)).sessionToken),
      softAuthenticator('Ed25519'),
    );
    auth.clock.advance({ minutes: 10, milliseconds: 1 });
    const before = {
      events: await eventCount(auth),
      rows: await sealedRows(auth, 'auth.credential'),
    };
    expect(codeOf(await revoke(auth, cId, password.sessionToken))).toBe(
      'auth.reauthentication_required',
    );
    expect(await eventCount(auth)).toBe(before.events);
    expect(await sealedRows(auth, 'auth.credential')).toEqual(before.rows);

    const fresh = passkeyAnswer(await passkeySignIn(auth, b));
    expect(fresh.subject).toBe(subject);
    expect((await revoke(auth, cId, fresh.sessionToken)).ok).toBe(true);

    // A password needs no recent sign-in: the old password session may still revoke it.
    auth.clock.advance({ minutes: 11 });
    expect((await revoke(auth, passwordCredential, password.sessionToken)).ok).toBe(true);
  });
});
