import { testOperator, testPrincipal } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { bootAuth, type StorageKind } from './support/boot-auth.ts';
import { configurePasskeys, registeredPasskey, sealedRows } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

describe.each(['memory', 'pglite'] as const)('passkey link access on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot() {
    const auth = await bootAuth(kind);
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    await enrol(auth);
    const session = await signIn(auth);
    const headers = asBearer(session.sessionToken);
    const subject = await subjectOf(auth, session);
    const credentialId = await registeredPasskey(auth, headers, softAuthenticator('Ed25519'));
    return { auth, headers, subject, credentialId };
  }

  test('an issue by a session user, another resolver or nobody is refused and writes no link', {
    timeout,
  }, async () => {
    const { auth, headers, subject } = await boot();
    const inputs = [{ subject, allowExisting: true }, {}];
    for (const input of inputs) {
      const given = JSON.stringify(input);
      expect(codeOf(await auth.request('auth.issuePasskeyLink', input, { headers })), given).toBe(
        'core.forbidden',
      );
      const other = await auth
        .client(testPrincipal(subject))
        .attempt('auth.issuePasskeyLink', input as never);
      expect(other.ok ? undefined : other.error.code, given).toBe('core.forbidden');
      const nobody = await auth.request('auth.issuePasskeyLink', input);
      expect(['core.unauthenticated', 'core.forbidden'], given).toContain(codeOf(nobody));
    }
    expect(await sealedRows(auth, 'auth.passkeyLink')).toEqual([]);
  });

  test('a rename or a list by nobody, another resolver or an operator is refused and writes nothing', {
    timeout,
  }, async () => {
    const { auth, subject, credentialId } = await boot();
    const before = (await sealedRows(auth, 'auth.credential')).find(
      (row) => row.id === credentialId,
    );
    const rename = { id: credentialId, label: 'Stolen' };
    const nobody = await auth.request('auth.credential.rename', rename);
    expect(['core.unauthenticated', 'core.forbidden']).toContain(codeOf(nobody));
    expect(['core.unauthenticated', 'core.forbidden']).toContain(
      codeOf(await auth.request('auth.listPasskeys', {})),
    );
    for (const principal of [testPrincipal(subject), testOperator()]) {
      const client = auth.client(principal);
      const renamed = await client.attempt('auth.credential.rename', rename as never);
      expect(renamed.ok).toBe(false);
      const listed = await client.attempt('auth.listPasskeys', {} as never);
      expect(listed.ok).toBe(false);
    }
    const after = (await sealedRows(auth, 'auth.credential')).find(
      (row) => row.id === credentialId,
    );
    expect(after).toEqual(before);
    expect(after?.name).toBeUndefined();
  });
});
