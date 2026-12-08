import { erasure } from '@keelwerk/events';
import { findPlaintext, type LoggedLine, recordingLogger } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, grace, signIn, subjectOf } from './support/auth-calls.ts';
import { authErasingApp, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { configurePasskeys, registeredPasskey, sealedRows } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

type Row = Readonly<Record<string, unknown>>;

describe.each(['memory', 'pglite'] as const)('renaming a passkey on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(lines: LoggedLine[] = []) {
    const worker = erasure({ pollMs: 3_600_000 });
    const auth = await bootAuth(kind, {}, recordingLogger(lines), undefined, authErasingApp, [
      worker,
    ]);
    onTestFinished(() => auth.runtime.stop());
    const walk = walkStore(auth, kind);
    await configurePasskeys(auth);
    await enrol(auth);
    const session = await signIn(auth);
    const headers = asBearer(session.sessionToken);
    const subject = await subjectOf(auth, session);
    const credentialId = await registeredPasskey(auth, headers, softAuthenticator('Ed25519'));
    const rename = (id: string, label: unknown, as: Record<string, string> = headers) =>
      auth.request('auth.credential.rename', { id, label }, { headers: as });
    const listed = async (): Promise<readonly Row[]> => {
      const done = await auth.request('auth.listPasskeys', {}, { headers });
      if (!done.ok) throw done.error;
      return (done.value as { passkeys: Row[] }).passkeys;
    };
    const credential = async (id: string) =>
      (await sealedRows(auth, 'auth.credential', { includeErased: true })).find(
        (row) => row.id === id,
      );
    return { auth, worker, walk, headers, subject, credentialId, rename, listed, credential };
  }

  test('stores the trimmed name, which the list answers as label, and leaves label unwritten', {
    timeout,
  }, async () => {
    const { auth, headers, credentialId, rename, listed, credential } = await boot();
    const second = await registeredPasskey(auth, headers, softAuthenticator('P-256'));
    expect((await listed()).every((row) => row.label === undefined)).toBe(true);
    const done = await rename(credentialId, '  Téléphone de Jens 😀 ');
    expect(done.ok).toBe(true);
    expect(done.ok && done.value).toEqual({ credentialId });
    expect(await credential(credentialId)).toMatchObject({ name: 'Téléphone de Jens 😀' });
    expect((await credential(credentialId))?.label).toBeUndefined();
    const rows = await listed();
    expect(rows.find((row) => row.credentialId === credentialId)?.label).toBe(
      'Téléphone de Jens 😀',
    );
    expect(rows.find((row) => row.credentialId === second)?.label).toBeUndefined();
    const sixty = 'n'.repeat(60);
    expect((await rename(credentialId, sixty)).ok).toBe(true);
    expect((await credential(credentialId))?.name).toBe(sixty);
  });

  test('refuses an empty name, one of 61 characters, a control character and a lone surrogate', {
    timeout,
  }, async () => {
    const { credentialId, rename, credential } = await boot();
    const before = await credential(credentialId);
    for (const label of [
      '',
      '   ',
      '\t\n',
      'n'.repeat(61),
      'a\nb',
      'a\u0085b',
      'a\u009Bb',
      'a\uD800b',
      7,
    ]) {
      expect(codeOf(await rename(credentialId, label)), JSON.stringify(label)).toBe(
        'core.validation',
      );
    }
    expect(await credential(credentialId)).toEqual(before);
  });

  test("refuses another subject's credential and a revoked one", { timeout }, async () => {
    const { auth, headers, credentialId, rename, credential } = await boot();
    await enrol(auth, grace);
    const other = asBearer((await signIn(auth, grace)).sessionToken);
    const foreign = await rename(credentialId, 'Mine now', other);
    expect(codeOf(foreign)).toBe('core.not_found');
    expect((await credential(credentialId))?.name).toBeUndefined();

    const revoked = await auth.request('auth.credential.revoke', { id: credentialId }, { headers });
    expect(revoked.ok).toBe(true);
    const done = await rename(credentialId, 'Too late');
    expect(done.ok).toBe(false);
    expect((await credential(credentialId))?.name).toBeUndefined();
  });

  test('keeps the name in no row, event, meta, receipt or log line in plain, and reads as absent after the erasure', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const { auth, worker, walk, headers, subject, credentialId, rename, credential } =
      await boot(lines);
    const name = 'Kitchen tablet 7731';
    const commandId = crypto.randomUUID();
    const done = await auth.request(
      'auth.credential.rename',
      { id: credentialId, label: name },
      { headers, commandId },
    );
    expect(done.ok).toBe(true);
    expect((await credential(credentialId))?.name).toBe(name);
    const { text } = await walk.contents();
    expect(text.length).toBeGreaterThan(0);
    expect(findPlaintext(text, [name])).toEqual([]);
    expect(JSON.stringify(lines)).not.toContain(name);
    expect(JSON.stringify(await auth.inUnit((unit) => unit.receipts.get(commandId)))).not.toContain(
      name,
    );

    const erased = await auth.request(
      'core.eraseSubject',
      { subjectId: subject, reason: 'subjectRequest' },
      { headers, commandId: crypto.randomUUID() },
    );
    expect(erased.ok).toBe(true);
    await auth.runtime.drainJobs();
    await worker.pass();
    await auth.runtime.drainJobs();
    expect((await credential(credentialId))?.name ?? undefined).toBeUndefined();
    expect(findPlaintext((await walk.contents()).text, [name])).toEqual([]);
    expect(codeOf(await rename(credentialId, 'Again'))).toBeDefined();
    expect(await sealedRows(auth, 'auth.credential')).toEqual([]);
  });
});
