import { findPlaintext, type LoggedLine, recordingLogger, testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, asCookie, codeOf } from './support/auth-calls.ts';
import { bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer, publicIdOf, registerByLink } from './support/link-calls.ts';
import { configurePasskeys, sealedRows } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

const person1 = '018f0000-0000-7000-8000-000000000001';
const person2 = '018f0000-0000-7000-8000-000000000002';
const person3 = '018f0000-0000-7000-8000-000000000003';

describe.each(['memory', 'pglite'] as const)('passkey links on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(lines: LoggedLine[] = []) {
    const auth = await bootAuth(kind, {}, recordingLogger(lines));
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    return auth;
  }

  test('the operator link registers a first passkey and signs the person in', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const auth = await boot(lines);
    const walk = walkStore(auth, kind);
    const issued = await issueLink(auth, { subject: person1 });
    expect(issued.subject).toBe(person1);
    expect(issued.token).toMatch(/^pkl_[a-z2-7]{26}_/);
    expect(issued.expiresAt.toString()).toBe(auth.clock.now().add({ minutes: 15 }).toString());

    const checked = await auth.request('auth.checkPasskeyLink', { token: issued.token });
    expect(checked.ok && (checked.value as { subject: string }).subject).toBe(person1);
    expect(checked.ok && String((checked.value as { expiresAt: unknown }).expiresAt)).toBe(
      issued.expiresAt.toString(),
    );

    const { ceremonyId, outcome } = await registerByLink(
      auth,
      issued.token,
      softAuthenticator('P-256'),
    );
    const answer = linkAnswer(outcome);
    expect(answer.subject).toBe(person1);
    for (const headers of [asBearer(answer.sessionToken), asCookie(answer.sessionToken)]) {
      const who = await auth.request('auth.whoami', {}, { headers });
      expect(who.ok && (who.value as { subject: string }).subject).toBe(person1);
    }

    const credentials = await sealedRows(auth, 'auth.credential');
    expect(credentials).toHaveLength(1);
    expect(credentials[0]).toMatchObject({
      id: answer.credentialId,
      subject: person1,
      kind: 'passkey',
      addedBy: 'link',
    });
    const [link] = await sealedRows(auth, 'auth.passkeyLink');
    expect(link?.usedAt).toBeDefined();
    const ceremony = (await sealedRows(auth, 'auth.ceremony')).find((row) => row.id === ceremonyId);
    expect(ceremony).toMatchObject({ kind: 'register', linkId: link?.id });
    expect(ceremony?.usedAt).toBeDefined();

    const listed = await auth.request(
      'auth.listPasskeys',
      {},
      { headers: asBearer(answer.sessionToken) },
    );
    expect(listed.ok && (listed.value as { passkeys: unknown[] }).passkeys).toMatchObject([
      { credentialId: answer.credentialId, addedBy: 'link' },
    ]);

    expect(findPlaintext((await walk.contents()).text, [issued.token])).toEqual([]);
    expect(JSON.stringify(lines)).not.toContain(issued.token);
    expect(JSON.stringify(lines)).not.toContain(publicIdOf(issued.token));
    const issuedLines = lines.filter((line) => line.message === 'passkey link issued');
    expect(issuedLines).toHaveLength(1);
    expect(issuedLines[0]?.fields).toMatchObject({
      subject: person1,
      expiresAt: issued.expiresAt.toString(),
    });
  });

  test('a new link retires the older one', { timeout }, async () => {
    const lines: LoggedLine[] = [];
    const auth = await boot(lines);
    const first = await issueLink(auth, { subject: person2 });
    const second = await issueLink(auth, { subject: person2 });
    expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: first.token }))).toBe(
      'auth.link_invalid',
    );
    expect(
      lines.filter((line) => line.message === 'passkey link refused').map((l) => l.fields),
    ).toMatchObject([{ check: 'used' }]);
    expect((await auth.request('auth.checkPasskeyLink', { token: second.token })).ok).toBe(true);
    const rows = await sealedRows(auth, 'auth.passkeyLink');
    expect(rows.filter((row) => row.usedAt === undefined)).toHaveLength(1);
  });

  test('a subject with a passkey needs allowExisting, and the second passkey shares its handle', {
    timeout,
  }, async () => {
    const auth = await boot();
    const first = await issueLink(auth, { subject: person3 });
    const one = softAuthenticator('Ed25519');
    linkAnswer((await registerByLink(auth, first.token, one)).outcome);

    const refused = await auth
      .client(testOperator())
      .attempt('auth.issuePasskeyLink', { subject: person3 } as never);
    expect(refused.ok ? undefined : refused.error.code).toBe('auth.passkey_exists');
    expect(await sealedRows(auth, 'auth.passkeyLink')).toHaveLength(1);

    const again = await issueLink(auth, { subject: person3, allowExisting: true });
    const two = softAuthenticator('P-256');
    linkAnswer((await registerByLink(auth, again.token, two)).outcome);
    const credentials = await sealedRows(auth, 'auth.credential');
    expect(credentials).toHaveLength(2);
    expect(credentials[0]?.userHandle).toBe(credentials[1]?.userHandle);
    expect(two.userHandle).toBe(one.userHandle);
  });

  test('a link without a subject draws a fresh opaque subject each time', { timeout }, async () => {
    const lines: LoggedLine[] = [];
    const auth = await boot(lines);
    const walk = walkStore(auth, kind);
    const a = await issueLink(auth);
    const b = await issueLink(auth, { allowExisting: true });
    expect(a.subject).toMatch(/^[0-9a-f]{32}$/);
    expect(b.subject).toMatch(/^[0-9a-f]{32}$/);
    expect(a.subject).not.toBe(b.subject);
    const checked = await auth.request('auth.checkPasskeyLink', { token: b.token });
    expect(checked.ok && (checked.value as { subject: string }).subject).toBe(b.subject);
    const answer = linkAnswer(
      (await registerByLink(auth, b.token, softAuthenticator('Ed25519'))).outcome,
    );
    expect(answer.subject).toBe(b.subject);
    const who = await auth.request('auth.whoami', {}, { headers: asBearer(answer.sessionToken) });
    expect(who.ok && (who.value as { subject: string }).subject).toBe(b.subject);
    expect((await sealedRows(auth, 'auth.credential'))[0]).toMatchObject({
      addedBy: 'link',
      subject: b.subject,
    });
    expect(findPlaintext((await walk.contents()).text, [a.token, b.token])).toEqual([]);
    expect(JSON.stringify(lines)).not.toContain(a.token);
    expect(JSON.stringify(lines)).not.toContain(b.token);
  });
});
