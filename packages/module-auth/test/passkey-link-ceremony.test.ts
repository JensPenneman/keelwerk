import { createHash, randomBytes } from 'node:crypto';
import { findPlaintext } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer, registerByLink } from './support/link-calls.ts';
import { configurePasskeys, freshHandleNonce, sealedRows } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

const person = '018f0000-0000-7000-8000-000000000021';
type Started = { ceremonyId: string; options: { user: { id: string }; challenge: string } };

describe.each(['memory', 'pglite'] as const)(
  'passkey link ceremonies on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot() {
      const auth = await bootAuth(kind);
      onTestFinished(() => auth.runtime.stop());
      await configurePasskeys(auth);
      await configurePasskeys(auth, 'globex');
      return auth;
    }

    const startOf = async (
      auth: BootedAuth,
      token: string,
      handleNonce = freshHandleNonce(),
      commandId?: string,
    ): Promise<Started> => {
      const started = await auth.request(
        'auth.startLinkRegistration',
        { token, handleNonce },
        commandId === undefined ? {} : { commandId },
      );
      if (!started.ok) throw started.error;
      return started.value as Started;
    };

    /** The random answers the start recorded, from the decision record of the ceremony's created event. */
    async function randomAnswers(auth: BootedAuth, ceremonyId: string): Promise<string[]> {
      const events = await auth.inUnit((unit) =>
        unit.events.readStream({ type: 'auth.ceremony', id: ceremonyId }),
      );
      return (events[0]?.decision?.answers ?? [])
        .filter((a) => a.kind === 'random')
        .map((a) => a.value);
    }

    const finishWith = (auth: BootedAuth, started: Started, overrides = {}) =>
      auth.request('auth.finishLinkRegistration', {
        ceremonyId: started.ceremonyId,
        credential: softAuthenticator('P-256').create(started.options, {
          origin: 'https://acme.example',
          ...overrides,
        }),
      });

    test('a wrong origin, a replayed challenge and a tampered signature leave the link unused', {
      timeout,
    }, async () => {
      const auth = await boot();
      const { token } = await issueLink(auth, { subject: person });
      const other = await startOf(auth, token);
      const commandId = crypto.randomUUID();
      const refusals = [
        { origin: 'https://evil.example' },
        { origin: 'https://globex.example' },
        { challenge: other.options.challenge },
      ];
      for (const overrides of refusals) {
        const started = await startOf(auth, token);
        expect(codeOf(await finishWith(auth, started, overrides)), JSON.stringify(overrides)).toBe(
          'auth.passkey_refused',
        );
        expect((await sealedRows(auth, 'auth.passkeyLink'))[0]?.usedAt).toBeUndefined();
      }
      const packed = await startOf(auth, token);
      const tampered = await auth.request('auth.finishLinkRegistration', {
        ceremonyId: packed.ceremonyId,
        credential: softAuthenticator('P-256', 'packed').create(packed.options, {
          origin: 'https://acme.example',
          flipSignature: true,
        }),
      });
      expect(codeOf(tampered)).toBe('auth.passkey_refused');
      expect(await sealedRows(auth, 'auth.credential')).toEqual([]);
      expect((await sealedRows(auth, 'auth.passkeyLink'))[0]?.usedAt).toBeUndefined();

      const started = await startOf(auth, token, freshHandleNonce(), commandId);
      expect(linkAnswer(await finishWith(auth, started)).subject).toBe(person);
      expect((await sealedRows(auth, 'auth.passkeyLink'))[0]?.usedAt).toBeDefined();
      const receipt = JSON.stringify(await auth.inUnit((unit) => unit.receipts.get(commandId)));
      expect(receipt).toContain(started.ceremonyId);
      expect(receipt).not.toContain(started.options.challenge);
      expect(receipt).not.toContain(started.options.user.id);
    });

    test('a nonce that is not 32 bytes of canonical base64url is a validation error and writes nothing', {
      timeout,
    }, async () => {
      const auth = await boot();
      const { token } = await issueLink(auth, { subject: person });
      const good = randomBytes(32).toString('base64url');
      const refused: unknown[] = [
        randomBytes(31).toString('base64url'),
        randomBytes(33).toString('base64url'),
        `${good}=`,
        `${good.slice(0, 42)}B`,
        undefined,
      ];
      for (const handleNonce of refused) {
        const input = handleNonce === undefined ? { token } : { token, handleNonce };
        expect(
          codeOf(await auth.request('auth.startLinkRegistration', input)),
          String(handleNonce),
        ).toBe('core.validation');
      }
      expect(await sealedRows(auth, 'auth.ceremony')).toEqual([]);
    });

    test('a first handle is the SHA-256 of the recorded random answer and the nonce, and neither is stored in plain', {
      timeout,
    }, async () => {
      const auth = await boot();
      const walk = walkStore(auth, kind);
      const { token } = await issueLink(auth, { subject: person });
      const handleNonce = freshHandleNonce();
      const started = await startOf(auth, token, handleNonce);
      const answers = await randomAnswers(auth, started.ceremonyId);
      expect(answers).toHaveLength(2);
      expect(answers[0]).toBe(started.options.challenge);
      const expected = createHash('sha256')
        .update(
          Buffer.concat([
            Buffer.from(answers[1] ?? '', 'base64url'),
            Buffer.from(handleNonce, 'base64url'),
          ]),
        )
        .digest('base64url');
      expect(started.options.user.id).toBe(expected);
      const forms = [started.options.user.id, handleNonce].flatMap((text) => {
        const bytes = Buffer.from(text, 'base64url');
        return [text, bytes.toString('hex'), bytes.toString('latin1')];
      });
      expect(findPlaintext((await walk.contents()).text, forms)).toEqual([]);
    });

    test('a live passkey or an open session ceremony gives its handle again and draws nothing', {
      timeout,
    }, async () => {
      const auth = await boot();
      await enrol(auth);
      const session = await signIn(auth);
      const headers = asBearer(session.sessionToken);
      const subject = await subjectOf(auth, session);
      const mine = await auth.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!mine.ok) throw mine.error;
      const open = mine.value as Started;
      const { token } = await issueLink(auth, { subject });
      const reused = await startOf(auth, token);
      expect(reused.options.user.id).toBe(open.options.user.id);
      expect(await randomAnswers(auth, reused.ceremonyId)).toHaveLength(1);

      const device = softAuthenticator('Ed25519');
      linkAnswer((await registerByLink(auth, token, device)).outcome);
      const again = await issueLink(auth, { subject, allowExisting: true });
      const next = await startOf(auth, again.token);
      expect(next.options.user.id).toBe(device.userHandle);
      expect(await randomAnswers(auth, next.ceremonyId)).toHaveLength(1);
    });

    test('a link finish whose handle no live passkey carries is refused as an invalid ceremony', {
      timeout,
    }, async () => {
      const auth = await boot();
      const first = await issueLink(auth, { subject: person });
      linkAnswer((await registerByLink(auth, first.token, softAuthenticator('Ed25519'))).outcome);
      const again = await issueLink(auth, { subject: person, allowExisting: true });
      const open = await startOf(auth, again.token);
      // Two starts that read at the same moment can each draw a handle: the stores serialise units, so
      // the ceremony of a second handle is written as a race on PostgreSQL would leave it.
      const descriptor = auth.runtime.app.registry.entities.get('auth.ceremony')?.descriptor;
      if (descriptor === undefined) throw new Error('no auth.ceremony');
      const strangerId = crypto.randomUUID();
      await auth.inUnit(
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
      const answer = softAuthenticator('P-256').create(open.options, {
        origin: 'https://acme.example',
      });
      const finish = (ceremonyId: string) =>
        auth.request('auth.finishLinkRegistration', { ceremonyId, credential: answer });
      expect(codeOf(await finish(strangerId))).toBe('auth.ceremony_invalid');
      expect((await finish(open.ceremonyId)).ok).toBe(true);
    });
  },
);
