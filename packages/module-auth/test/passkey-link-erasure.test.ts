import { erasure } from '@keelwerk/events';
import { findPlaintext, type LoggedLine, recordingLogger } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer } from './support/auth-calls.ts';
import { authErasingApp, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer } from './support/link-calls.ts';
import {
  base64urlForms,
  configurePasskeys,
  freshHandleNonce,
  sealedRows,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

describe.each(['memory', 'pglite'] as const)(
  "an erased link subject's passkey on %s",
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    test('keeps the handle and the nonce in plain nowhere, and the sealed handles read as absent after the erasure', {
      timeout,
    }, async () => {
      const lines: LoggedLine[] = [];
      const worker = erasure({ pollMs: 3_600_000 });
      const auth = await bootAuth(kind, {}, recordingLogger(lines), undefined, authErasingApp, [
        worker,
      ]);
      onTestFinished(() => auth.runtime.stop());
      const walk = walkStore(auth, kind);
      await configurePasskeys(auth);
      const { token, subject } = await issueLink(auth);
      const handleNonce = freshHandleNonce();
      const started = await auth.request('auth.startLinkRegistration', { token, handleNonce });
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as {
        ceremonyId: string;
        options: { user: { id: string } };
      };
      const device = softAuthenticator('P-256');
      const answer = linkAnswer(
        await auth.request('auth.finishLinkRegistration', {
          ceremonyId,
          credential: device.create(options, { origin: 'https://acme.example' }),
        }),
      );
      const handle = options.user.id;
      expect(handle).toHaveLength(43);
      const markers = base64urlForms(handle, handleNonce);
      const passkeyRows = (await sealedRows(auth, 'auth.credential')).filter(
        (row) => row.kind === 'passkey',
      );
      expect(passkeyRows).toMatchObject([{ subject, userHandle: handle }]);
      expect(await sealedRows(auth, 'auth.ceremony')).toMatchObject([{ userHandle: handle }]);

      const before = await walk.contents();
      expect(before.text.length).toBeGreaterThan(0);
      expect(findPlaintext(before.text, markers)).toEqual([]);
      for (const marker of markers) expect(JSON.stringify(lines)).not.toContain(marker);

      const erased = await auth.request(
        'core.eraseSubject',
        { subjectId: subject, reason: 'subjectRequest' },
        { headers: asBearer(answer.sessionToken), commandId: crypto.randomUUID() },
      );
      expect(erased.ok).toBe(true);
      await auth.runtime.drainJobs();
      await worker.pass();
      await auth.runtime.drainJobs();

      expect(await sealedRows(auth, 'auth.credential')).toEqual([]);
      const credentials = await sealedRows(auth, 'auth.credential', { includeErased: true });
      expect(credentials).toHaveLength(1);
      const ceremonies = await sealedRows(auth, 'auth.ceremony', { includeErased: true });
      expect(ceremonies).toHaveLength(1);
      for (const row of [credentials[0], ceremonies[0]]) {
        expect(row?.userHandle ?? undefined).toBeUndefined();
      }
      expect(findPlaintext((await walk.contents()).text, markers)).toEqual([]);
    });
  },
);
