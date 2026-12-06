import type { Unit } from '@keelwerk/core';
import { erasure } from '@keelwerk/events';
import { findPlaintext } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { livePasskeys } from '../src/lib/live-passkeys.ts';
import { asBearer, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import {
  authErasingApp,
  type BootedAuth,
  bootAuth,
  type StorageKind,
} from './support/boot-auth.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import { configurePasskeys, freshHandleNonce } from './support/passkey-calls.ts';
import { type SoftAuthenticator, softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

type Row = Readonly<Record<string, unknown>>;

/** Every form a user handle and its nonce could be found in: base64url text, hex, and the raw bytes as latin1. */
function handleForms(handle: string, handleNonce: string): string[] {
  return [handle, handleNonce].flatMap((text) => {
    const bytes = Buffer.from(text, 'base64url');
    return [text, bytes.toString('hex'), bytes.toString('latin1')];
  });
}

/** The rows of an entity with sealed values opened (an erased subject's read as absent); with `includeErased`, also the erased tombstones that no load of the module sees. */
function rowsOf(auth: BootedAuth, entity: string, includeErased = false): Promise<readonly Row[]> {
  const descriptor = auth.runtime.app.registry.entities.get(entity)?.descriptor;
  if (descriptor === undefined) throw new Error(`no ${entity}`);
  return auth.inUnit(
    async (unit: Unit) =>
      (
        await unit.rows.find(descriptor, {
          select: Object.keys(descriptor.fields),
          includeErased,
          includeArchived: includeErased,
        })
      ).rows,
    { sealed: true },
  );
}

/** Runs `livePasskeys` over rows that are already loaded: the filter it applies, without a decision. */
function liveAmong(rows: readonly Row[], subject: string): readonly unknown[] {
  const answer = { [Symbol.iterator]: () => ({ next: () => ({ done: true, value: rows }) }) };
  const loaded = {
    load: { auth: { credential: { many: () => answer } } },
  } as unknown as Parameters<typeof livePasskeys>[0];
  const run = livePasskeys(loaded, subject as Parameters<typeof livePasskeys>[1]);
  const step = run.next();
  if (step.done !== true) throw new Error('livePasskeys asked for more than the one load');
  return step.value;
}

describe.each(['memory', 'pglite'] as const)(
  "an erased subject's passkey on %s",
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    /** Boots the app with the erasure worker and signs a person in; the device registers through `register`. */
    async function boot() {
      const worker = erasure({ pollMs: 3_600_000 });
      const auth = await bootAuth(kind, {}, undefined, undefined, authErasingApp, [worker]);
      onTestFinished(() => auth.runtime.stop());
      const walk = walkStore(auth, kind);
      await configurePasskeys(auth);
      await enrol(auth);
      const session = await signIn(auth);
      const headers = asBearer(session.sessionToken);
      const subject = await subjectOf(auth, session);
      const erase = async () => {
        const erased = await auth.request(
          'core.eraseSubject',
          { subjectId: subject, reason: 'subjectRequest' },
          { headers, commandId: crypto.randomUUID() },
        );
        expect(erased.ok).toBe(true);
        await auth.runtime.drainJobs();
        await worker.pass();
        await auth.runtime.drainJobs();
      };
      /** Starts and finishes one registration with a fresh nonce; the start and the finish carry command ids of their own. */
      const register = async (device: SoftAuthenticator) => {
        const handleNonce = freshHandleNonce();
        const startId = crypto.randomUUID();
        const started = await auth.request(
          'auth.startPasskeyRegistration',
          { handleNonce },
          { headers, commandId: startId },
        );
        if (!started.ok) throw started.error;
        const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
        const finishId = crypto.randomUUID();
        const mid = await walk.contents();
        const done = await auth.request(
          'auth.finishPasskeyRegistration',
          {
            ceremonyId,
            credential: device.create(options, { origin: 'https://acme.example' }),
          },
          { headers, commandId: finishId },
        );
        if (!done.ok) throw done.error;
        const end = await walk.contents();
        return {
          finishDigests: end.digests.filter((digest) => !mid.digests.includes(digest)),
          finishId,
          startId,
          handleNonce,
          credentialRowId: (done.value as { credentialId: string }).credentialId,
        };
      };
      return { auth, walk, subject, erase, register };
    }

    test('reads as absent, shows in no row, event or receipt, and is no live passkey', {
      timeout,
    }, async () => {
      const { auth, walk, subject, erase, register } = await boot();
      const device = softAuthenticator('P-256');
      const { finishDigests, finishId, credentialRowId, handleNonce } = await register(device);
      const credentialId = Buffer.from(device.credentialId).toString('base64url');
      const publicKey = Buffer.from(encodeCbor(device.coseKey)).toString('base64url');
      const handle = device.userHandle ?? '';
      expect(handle).toHaveLength(43);

      const rows = (await rowsOf(auth, 'auth.credential')).filter((row) => row.kind === 'passkey');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ passkeyId: credentialId, publicKey, userHandle: handle });
      expect(liveAmong(rows, subject)).toHaveLength(1);
      expect(await rowsOf(auth, 'auth.ceremony')).toMatchObject([{ userHandle: handle }]);

      // The finish's receipt and decision digests are keyed under the subject, before the erasure.
      expect(finishDigests.length).toBeGreaterThan(0);
      const receipt = await auth.inUnit((unit) => unit.receipts.get(finishId));
      expect(receipt?.fingerprint).toMatch(/^kwf1\.[0-9a-f]{64}$/);

      await erase();

      // An erased row is a tombstone that no load of the module sees; the kernel's own read shows what it holds.
      expect(await rowsOf(auth, 'auth.credential')).toEqual([]);
      const after = (await rowsOf(auth, 'auth.credential', true)).filter(
        (row) => row.id === credentialRowId,
      );
      expect(after).toHaveLength(1);
      for (const member of ['passkeyId', 'publicKey', 'userHandle']) {
        expect(after[0]?.[member] ?? undefined, member).toBeUndefined();
      }
      const ceremonies = await rowsOf(auth, 'auth.ceremony', true);
      expect(ceremonies).toHaveLength(1);
      expect(ceremonies[0]?.userHandle ?? undefined).toBeUndefined();
      expect(liveAmong(after, subject)).toEqual([]);
      const { text } = await walk.contents();
      expect(text.length).toBeGreaterThan(0);
      // The texts the person's device and a later log would show, and the raw bytes inside any blob.
      const markers = [
        credentialId,
        publicKey,
        Buffer.from(device.credentialId).toString('latin1'),
        Buffer.from(encodeCbor(device.coseKey)).toString('latin1'),
        ...handleForms(handle, handleNonce),
      ];
      expect(findPlaintext(text, markers)).toEqual([]);
      // The probe sees raw bytes that a stored base64url blob (a kept attestationObject) carries.
      const blob = JSON.stringify({
        kept: Buffer.from([1, ...device.credentialId, 4]).toString('base64url'),
      });
      expect(findPlaintext(blob, [credentialId])).toEqual([]);
      expect(findPlaintext(blob, markers)).toHaveLength(1);
      // The finish's receipt no longer holds its keyed fingerprint once the subject's key is gone.
      const left = await auth.inUnit((unit) => unit.receipts.get(finishId));
      expect(left?.fingerprint ?? '').not.toMatch(/^kwf1\./);
      // Its decision digests are keyed under that same key (kwd1), never the base key (kwb1).
      expect(finishDigests.every((digest) => digest.startsWith('kwd1.'))).toBe(true);
    });

    test('the user handle and its nonce are found nowhere after the erasure, and the start receipt holds no keyed fingerprint', {
      timeout,
    }, async () => {
      const { auth, walk, erase, register } = await boot();
      const device = softAuthenticator('P-256');
      const { startId, handleNonce } = await register(device);
      const handle = device.userHandle ?? '';
      expect(handle).toHaveLength(43);
      const markers = handleForms(handle, handleNonce);
      const before = await auth.inUnit((unit) => unit.receipts.get(startId));
      expect(before?.fingerprint).toMatch(/^kwf1\.[0-9a-f]{64}$/);
      await erase();
      const { text } = await walk.contents();
      expect(text.length).toBeGreaterThan(0);
      expect(findPlaintext(text, markers)).toEqual([]);
      // The probe sees each form: the handle in the text of a blob, and the raw bytes inside one.
      const blob = JSON.stringify({
        kept: Buffer.from([1, ...Buffer.from(handle, 'base64url'), 4]).toString('base64url'),
      });
      expect(findPlaintext(blob, markers)).toHaveLength(1);
      // The start ran for a signed-in user, so its receipt's fingerprint is keyed under that subject's
      // data key: the erasure destroys the key and replaces the fingerprint with the erased marker.
      const left = await auth.inUnit((unit) => unit.receipts.get(startId));
      expect(left?.fingerprint ?? '').not.toMatch(/^kwf1\./);
    });
  },
);
