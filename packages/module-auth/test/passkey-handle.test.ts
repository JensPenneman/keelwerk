import { createHash, randomBytes } from 'node:crypto';
import { findPlaintext } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import { type BootedBoth, bootBoth } from './support/boot-both.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

describe.each(['memory', 'pglite'] as const)(
  'the user handle of a passkey start on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot(): Promise<{ both: BootedBoth; headers: Record<string, string> }> {
      const both = await bootBoth(kind);
      onTestFinished(() => both.runtime.stop());
      await configurePasskeys(both);
      await enrol(both);
      const session = await signIn(both);
      // Reads the subject with the session once, so the first use of the session writes before the tests count.
      await subjectOf(both, session);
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
  },
);
