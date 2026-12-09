import { randomBytes } from 'node:crypto';
import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { startPostgres } from '@keelwerk/testing/postgres';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth } from './support/boot-auth.ts';
import { issueLink, linkAnswer, registerByLink } from './support/link-calls.ts';
import { type ParkedUnits, parkUnits, watchBlocked } from './support/park-units.ts';
import {
  configurePasskeys,
  freshHandleNonce,
  sealedRows,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const livePasskeys = async (auth: BootedAuth) =>
  (await sealedRows(auth, 'auth.credential')).filter(
    (row) => row.kind === 'passkey' && row.revokedAt === undefined,
  );

// Two write units must be open at once, which only PostgreSQL gives. A unit is held right after it
// rewrote a row, the other runs to its answer, and the held one is released: the gate decides the
// outcome, never a clock. Both commands declare `isolation: 'serializable'`, so the one that commits
// second fails with a serialization failure, is repeated by the write path, and sees what the first did.
describe('overlapping removals, finishes and issues on PostgreSQL', () => {
  let postgres: Awaited<ReturnType<typeof startPostgres>>;
  let auth: BootedAuth;
  let units: ParkedUnits;

  beforeAll(async () => {
    postgres = await startPostgres();
    auth = await bootAuth(
      'memory',
      { addressAttemptsPerMinute: 10_000, ceremonyStartsPerMinute: 10_000 },
      undefined,
      { factory: postgresAdapter({ ownerUrl: postgres.adminUrl }), url: postgres.appUrl },
    );
    await configurePasskeys(auth);
    units = parkUnits(auth.runtime.adapter);
  }, 120_000);

  afterAll(async () => {
    await auth?.runtime.stop();
    await postgres?.stop();
  });

  test('two removals of the last two passkeys: one succeeds, the other is the last credential', {
    timeout: 60_000,
  }, async () => {
    // A subject made by a link has no password: link, passkey A and session S, then passkey B by S.
    const { token } = await issueLink(auth);
    const opened = linkAnswer(
      (await registerByLink(auth, token, softAuthenticator('Ed25519'))).outcome,
    );
    const headers = asBearer(opened.sessionToken);
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    if (!started.ok) throw started.error;
    const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
    const added = await auth.request(
      'auth.finishPasskeyRegistration',
      {
        ceremonyId,
        credential: softAuthenticator('P-256').create(options, { origin: 'https://acme.example' }),
      },
      { headers },
    );
    if (!added.ok) throw added.error;
    const second = (added.value as { credentialId: string }).credentialId;
    expect(await livePasskeys(auth)).toHaveLength(2);

    const remove = (id: string) => auth.request('auth.credential.revoke', { id }, { headers });
    const parked = units.parkOn('auth.credential');
    const held = remove(opened.credentialId);
    await parked.arrived;
    const other = await remove(second);
    parked.release();
    const first = await held;
    const outcomes = [first, other];
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
    expect(outcomes.map(codeOf).filter((code) => code !== undefined)).toEqual([
      'auth.last_credential',
    ]);
    expect(await livePasskeys(auth)).toHaveLength(1);
  });

  test('two finishes at 24 live passkeys: one passkey is added, the other is refused as too many', {
    timeout: 120_000,
  }, async () => {
    const { token } = await issueLink(auth);
    const opened = linkAnswer(
      (await registerByLink(auth, token, softAuthenticator('Ed25519'))).outcome,
    );
    const headers = asBearer(opened.sessionToken);
    const subject = opened.subject;
    // 24 live passkeys for the subject: the one just made and 23 copies under other ids.
    const descriptor = auth.runtime.app.registry.entities.get('auth.credential')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.credential');
    await auth.inUnit(
      async (unit) => {
        const row = (
          await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })
        ).rows.find((candidate) => candidate.id === opened.credentialId);
        if (row === undefined) throw new Error('no passkey');
        await unit.rows.insert(
          descriptor,
          Array.from({ length: 23 }, () => ({
            ...row,
            id: crypto.randomUUID(),
            passkeyId: randomBytes(32).toString('base64url'),
            version: 0,
          })),
        );
      },
      { sealed: true },
    );
    expect((await livePasskeys(auth)).filter((row) => row.subject === subject)).toHaveLength(24);

    const open = async () => {
      const started = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      return {
        ceremonyId,
        credential: softAuthenticator('P-256').create(options, { origin: 'https://acme.example' }),
      };
    };
    const one = await open();
    const two = await open();
    const finish = (input: typeof one) =>
      auth.request('auth.finishPasskeyRegistration', input, { headers });
    const parked = units.parkOn('auth.ceremony');
    const held = finish(one);
    await parked.arrived;
    const other = await finish(two);
    parked.release();
    const first = await held;
    const outcomes = [first, other];
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
    expect(outcomes.map(codeOf).filter((code) => code !== undefined)).toEqual([
      'auth.too_many_records',
    ]);
    expect((await livePasskeys(auth)).filter((row) => row.subject === subject)).toHaveLength(25);
  });

  test('two issues of a link for one subject: one link stays live', {
    timeout: 60_000,
  }, async () => {
    // A subject that already holds a row, so no unit has to create the subject's key first.
    const person = { identifier: 'race@example.org', password: 'a long enough password 7' };
    await enrol(auth, person);
    const subject = await subjectOf(auth, await signIn(auth, person));
    const issue = () => issueLink(auth, { subject });
    const liveLinks = async () =>
      (await sealedRows(auth, 'auth.passkeyLink')).filter(
        (row) => row.subject === subject && row.usedAt === undefined,
      );
    // The first issue is held after it inserted its link: the second reads no link either.
    const parked = units.parkOn('auth.passkeyLink', 'insert');
    const held = issue();
    await parked.arrived;
    const other = await issue();
    parked.release();
    const first = await held;
    expect([first.subject, other.subject]).toEqual([subject, subject]);
    expect(await liveLinks()).toHaveLength(1);
  });

  test('two finishes of one sign-in ceremony: one session, the other auth.ceremony_invalid', {
    timeout: 60_000,
  }, async () => {
    const device = softAuthenticator('Ed25519');
    const { token } = await issueLink(auth);
    const opened = linkAnswer((await registerByLink(auth, token, device)).outcome);
    const { ceremonyId, options } = await startSignInCeremony(auth);
    const input = {
      ceremonyId,
      credential: device.assert(options, { origin: 'https://acme.example' }),
    };
    const sessionsOf = async () =>
      (await sealedRows(auth, 'auth.session')).filter(
        (row) => row.credentialId === opened.credentialId,
      ).length;
    const before = await sessionsOf();
    const finish = () => auth.request('auth.signInWithPasskey', input);
    // The first finish is held after it inserted the ceremony row; the second waits on that row.
    const parked = units.parkOn('auth.ceremony', 'insert');
    const held = finish();
    await parked.arrived;
    const watch = watchBlocked(postgres);
    const other = finish();
    await watch.blocked;
    watch.stop();
    parked.release();
    const outcomes = await Promise.all([held, other]);
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
    expect(outcomes.map(codeOf).filter((code) => code !== undefined)).toEqual([
      'auth.ceremony_invalid',
    ]);
    expect(await sessionsOf()).toBe(before + 1);
    expect(
      (await sealedRows(auth, 'auth.ceremony')).filter(
        (row) => row.kind === 'signIn' && row.id === ceremonyId,
      ),
    ).toHaveLength(1);
  });
});
