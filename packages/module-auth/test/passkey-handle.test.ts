import { createHash, randomBytes } from 'node:crypto';
import { findPlaintext } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import { type BootedBoth, bootBoth } from './support/boot-both.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

describe.each(['memory', 'pglite'] as const)(
  'the user handle of a passkey start on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot(
      { settled }: { settled: boolean } = { settled: true },
    ): Promise<{ both: BootedBoth; headers: Record<string, string> }> {
      const both = await bootBoth(kind);
      onTestFinished(() => both.runtime.stop());
      await configurePasskeys(both);
      await enrol(both);
      const session = await signIn(both);
      // The login queued a job that records its time on the profile (record-login.ts): it writes one
      // event and one receipt of its own, whenever the worker takes it, so a test that counts what a
      // request wrote lets it finish first.
      if (settled) await both.settle();
      return { both, headers: asBearer(session.sessionToken) };
    }

    /** The forms a text of base64url could be found in: the text, its hex, and its raw bytes as latin1. */
    const formsOf = (text: string): string[] => {
      const bytes = Buffer.from(text, 'base64url');
      return [text, bytes.toString('hex'), bytes.toString('latin1')];
    };

    /** The answers of the random kind the start recorded, from the decision record of the ceremony's created event. */
    async function randomAnswers(both: BootedBoth, ceremonyId: string): Promise<string[]> {
      const events = await both.inUnit((unit) =>
        unit.events.readStream({ type: 'auth.ceremony', id: ceremonyId }),
      );
      const decision = events[0]?.decision;
      return (decision?.answers ?? []).filter((a) => a.kind === 'random').map((a) => a.value);
    }

    test('keeps a new user handle and its nonce in no row, event, meta or receipt before any erasure', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      const walk = walkStore(both, kind);
      const handleNonce = freshHandleNonce();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce },
        { headers },
      );
      if (!started.ok) throw started.error;
      const handle = (started.value as { options: { user: { id: string } } }).options.user.id;
      expect(handle).toHaveLength(43);
      const { text } = await walk.contents();
      expect(text.length).toBeGreaterThan(0);
      expect(findPlaintext(text, [...formsOf(handle), ...formsOf(handleNonce)])).toEqual([]);
    });

    test('a new user handle is the SHA-256 of the recorded random answer followed by the nonce', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      const handleNonce = freshHandleNonce();
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce },
        { headers },
      );
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as {
        ceremonyId: string;
        options: { user: { id: string }; challenge: string };
      };
      const answers = await randomAnswers(both, ceremonyId);
      // The challenge is drawn first, the part of the handle second.
      expect(answers).toHaveLength(2);
      expect(answers[0]).toBe(options.challenge);
      const expected = createHash('sha256')
        .update(
          Buffer.concat([
            Buffer.from(answers[1] ?? '', 'base64url'),
            Buffer.from(handleNonce, 'base64url'),
          ]),
        )
        .digest('base64url');
      expect(options.user.id).toBe(expected);
      expect(options.user.id).not.toBe(answers[1]);
      // A start that reuses a live handle ignores the nonce and records the challenge's answer alone.
      const device = softAuthenticator('P-256');
      expect((await registerPasskey(both, headers, device)).ok).toBe(true);
      const again = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!again.ok) throw again.error;
      const reuse = again.value as { ceremonyId: string; options: { user: { id: string } } };
      expect(reuse.options.user.id).toBe(device.userHandle);
      expect(await randomAnswers(both, reuse.ceremonyId)).toHaveLength(1);
    });

    test('refuses a handle nonce that is not exactly 32 bytes of canonical base64url and writes nothing', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      const walk = walkStore(both, kind);
      const good = randomBytes(32).toString('base64url');
      const nonCanonical = `${good.slice(0, 42)}B`;
      const refused: unknown[] = [
        randomBytes(31).toString('base64url'),
        randomBytes(33).toString('base64url'),
        nonCanonical,
        `${good}=`,
        Buffer.from(Array.from({ length: 32 }, () => 0xfb))
          .toString('base64')
          .slice(0, 43),
        undefined,
        42,
      ];
      const count = async () => ({
        ceremonies: (await both.rows('auth.ceremony', { sealed: true })).length,
        events: (await both.inUnit((unit) => unit.events.readAll(null, { limit: 1000 }))).events
          .length,
        receipts: (await walk.contents()).fingerprints.length,
      });
      const before = await count();
      for (const handleNonce of refused) {
        const input = handleNonce === undefined ? {} : { handleNonce };
        const done = await both.request('auth.startPasskeyRegistration', input, { headers });
        expect(done.ok, String(handleNonce)).toBe(false);
        expect(codeOf(done), String(handleNonce)).toBe('core.validation');
      }
      expect(await count()).toEqual(before);
    });

    test('a refused start on a session nobody used yet writes no event, receipt or ceremony of its own', {
      timeout,
    }, async () => {
      const { both, headers } = await boot({ settled: false });
      const startId = crypto.randomUUID();
      const done = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: randomBytes(31).toString('base64url') },
        { headers, commandId: startId },
      );
      expect(codeOf(done)).toBe('core.validation');
      await both.settle();
      expect(await both.inUnit((unit) => unit.receipts.get(startId))).toBeUndefined();
      expect(await both.rows('auth.ceremony', { sealed: true })).toEqual([]);
      const events = await both.inUnit((unit) => unit.events.readAll(null, { limit: 1000 }));
      // The relying party; the sign-up's credential, its sign-up record and its profile; the credential
      // changed to carry that profile's id; the login; and the profile's login time that the login's job recorded.
      expect(events.events.map((event) => event.type)).toEqual([
        'auth.relyingParty.created',
        'auth.credential.created',
        'auth.credential.signedUp',
        'accounts.profile.created',
        'auth.credential.changed',
        'auth.credential.loggedIn',
        'accounts.profile.changed',
      ]);
    });

    const startOnce = async (both: BootedBoth, headers: Record<string, string>) => {
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!started.ok) throw started.error;
      return started.value as { ceremonyId: string; options: { user: { id: string } } };
    };

    const finishWith = (
      both: BootedBoth,
      headers: Record<string, string>,
      started: { ceremonyId: string; options: unknown },
    ) =>
      both.request(
        'auth.finishPasskeyRegistration',
        {
          ceremonyId: started.ceremonyId,
          credential: softAuthenticator('P-256').create(started.options, {
            origin: 'https://acme.example',
          }),
        },
        { headers },
      );

    test('two starts before the first finish share one handle, and both finishes store it', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      const first = await startOnce(both, headers);
      const second = await startOnce(both, headers);
      expect(second.options.user.id).toBe(first.options.user.id);
      // The second start drew no random answer for a handle: the challenge's alone.
      expect(await randomAnswers(both, second.ceremonyId)).toHaveLength(1);
      expect((await finishWith(both, headers, first)).ok).toBe(true);
      expect((await finishWith(both, headers, second)).ok).toBe(true);
      const handles = (await both.rows('auth.credential', { sealed: true }))
        .filter((row) => row.kind === 'passkey')
        .map((row) => row.userHandle);
      expect(handles).toEqual([first.options.user.id, first.options.user.id]);
    });

    test('a start after the open ceremony expired draws a new handle', { timeout }, async () => {
      const { both, headers } = await boot();
      const first = await startOnce(both, headers);
      both.clock.advance({ minutes: 6 });
      const second = await startOnce(both, headers);
      expect(second.options.user.id).not.toBe(first.options.user.id);
    });

    test('refuses a ceremony whose handle differs from a live passkey, and finishes the same answer on the ceremony that keeps it', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      const device = softAuthenticator('P-256');
      expect((await registerPasskey(both, headers, device)).ok).toBe(true);
      const open = await startOnce(both, headers);
      expect(open.options.user.id).toBe(device.userHandle);
      // Two starts that read at the same moment can each draw a handle. The memory and PGlite stores
      // serialise units, so the ceremony of a second handle is written as a race on PostgreSQL would leave it.
      const descriptor = both.runtime.app.registry.entities.get('auth.ceremony')?.descriptor;
      if (descriptor === undefined) throw new Error('no auth.ceremony');
      const strangerId = crypto.randomUUID();
      await both.inUnit(
        async (unit) => {
          const row = (
            await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })
          ).rows.find((candidate) => candidate.id === open.ceremonyId);
          if (row === undefined) throw new Error('no ceremony');
          await unit.rows.insert(descriptor, [
            {
              ...row,
              id: strangerId,
              userHandle: randomBytes(32).toString('base64url'),
              version: 0,
            },
          ]);
        },
        { sealed: true },
      );
      const answer = softAuthenticator('Ed25519').create(open.options, {
        origin: 'https://acme.example',
      });
      const finish = (ceremonyId: string) =>
        both.request(
          'auth.finishPasskeyRegistration',
          { ceremonyId, credential: answer },
          { headers },
        );
      expect(codeOf(await finish(strangerId))).toBe('auth.ceremony_invalid');
      expect((await finish(open.ceremonyId)).ok).toBe(true);
    });

    test('a subject with two live passkeys under two handles can still register another one', {
      timeout,
    }, async () => {
      const { both, headers } = await boot();
      expect((await registerPasskey(both, headers, softAuthenticator('P-256'))).ok).toBe(true);
      // Two starts that read at the same moment, then two finishes at the same moment, can leave two
      // handles on PostgreSQL. The memory and PGlite stores serialise units, so the credential copy is
      // written as a race on PostgreSQL would leave it: a copy of the first under another handle and
      // another passkey id.
      const descriptor = both.runtime.app.registry.entities.get('auth.credential')?.descriptor;
      if (descriptor === undefined) throw new Error('no auth.credential');
      await both.inUnit(
        async (unit) => {
          const row = (
            await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })
          ).rows.find((candidate) => candidate.kind === 'passkey');
          if (row === undefined) throw new Error('no passkey');
          await unit.rows.insert(descriptor, [
            {
              ...row,
              id: crypto.randomUUID(),
              passkeyId: randomBytes(32).toString('base64url'),
              userHandle: randomBytes(32).toString('base64url'),
              version: 0,
            },
          ]);
        },
        { sealed: true },
      );
      const handles = (await both.rows('auth.credential', { sealed: true }))
        .filter((row) => row.kind === 'passkey')
        .map((row) => row.userHandle);
      expect(new Set(handles).size).toBe(2);
      const open = await startOnce(both, headers);
      expect(handles).toContain(open.options.user.id);
      expect((await finishWith(both, headers, open)).ok).toBe(true);
    });
  },
);
