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
import { configurePasskeys, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

type Row = Readonly<Record<string, unknown>>;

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

    test('reads as absent, shows in no row, event or receipt, and is no live passkey', {
      timeout,
    }, async () => {
      const worker = erasure({ pollMs: 3_600_000 });
      const auth = await bootAuth(kind, {}, undefined, undefined, authErasingApp, [worker]);
      onTestFinished(() => auth.runtime.stop());
      const walk = walkStore(auth, kind);
      await configurePasskeys(auth);
      await enrol(auth);
      const session = await signIn(auth);
      const headers = asBearer(session.sessionToken);
      const subject = await subjectOf(auth, session);
      const device = softAuthenticator('P-256');
      const done = await registerPasskey(auth, headers, device);
      if (!done.ok) throw done.error;
      const credentialRowId = (done.value as { credentialId: string }).credentialId;
      const credentialId = Buffer.from(device.credentialId).toString('base64url');
      const publicKey = Buffer.from(encodeCbor(device.coseKey)).toString('base64url');
      const handle = device.userHandle ?? '';
      expect(handle).toHaveLength(43);

      const before = (await rowsOf(auth, 'auth.credential')).filter(
        (row) => row.kind === 'passkey',
      );
      expect(before).toHaveLength(1);
      expect(before[0]).toMatchObject({ passkeyId: credentialId, publicKey, userHandle: handle });
      expect(liveAmong(before, subject)).toHaveLength(1);
      expect(await rowsOf(auth, 'auth.ceremony')).toMatchObject([{ userHandle: handle }]);

      const erased = await auth.request(
        'core.eraseSubject',
        { subjectId: subject, reason: 'subjectRequest' },
        { headers, commandId: crypto.randomUUID() },
      );
      expect(erased.ok).toBe(true);
      await auth.runtime.drainJobs();
      await worker.pass();
      await auth.runtime.drainJobs();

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
      // The handle is not looked for here: the decision record of the start keeps the random bytes it was drawn from (7.9.3).
      expect(findPlaintext(text, [credentialId, publicKey])).toEqual([]);
    });
  },
);
