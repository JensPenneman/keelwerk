import type { ActorRef, QueuePause } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { describe, expect, test } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import { jobStoreHelpers } from './job-store-helpers.ts';

const { tenantA, tenantB, backend, deployment } = conformanceScopes;
const namespaceScope = { level: 'namespace', reason: 'conformance' } as const;
const operator: ActorRef = { kind: 'operator', id: 'op-1', via: 'socket' };
const other: ActorRef = { kind: 'operator', id: null, via: 'token' };
const scopeOne = '00000000-0000-4000-8000-0000000000c1';
const scopeTwo = '00000000-0000-4000-8000-0000000000c2';

function row(over: Partial<QueuePause> = {}): QueuePause {
  return {
    namespaceId: null,
    queue: 'commands',
    scopeId: null,
    pausedBy: operator,
    reason: 'maintenance',
    pausedAt: Temporal.Instant.from('2026-11-19T10:00:00.123Z'),
    ...over,
  };
}

/**
 * The queue pauses of S-121: the `kw_queue_pauses` store of a deployment-scope unit and the lane
 * predicate of the job store's take (`pausedScopes`), one list of cases for every adapter.
 */
export function queuePauseCases(
  subject: Pick<ConformanceSubject, 'run' | 'read'>,
  options: {
    /**
     * Whether the subject's deployment-scope unit reaches `kw_queue_pauses`. The table lives in the
     * control root only, and `describeAdapterConformance` runs a SQL adapter in the namespace of an
     * app, which has none: there the cases that read or write it skip, and a subject on the control
     * root (PGlite in data/test/pglite-queue-pauses.test.ts, PostgreSQL in
     * adapter-postgres/test/queue-pauses.postgres.test.ts) passes `true`.
     */
    readonly table: boolean;
    /** Whether the subject has the job tables of an app namespace, which the take cases need. */
    readonly jobs: boolean;
  },
): void {
  const tableCase = (name: string, body: () => Promise<void>): void => {
    test(name, async (context) => {
      if (!options.table) context.skip();
      await body();
    });
  };
  const jobCase = (name: string, body: () => Promise<void>): void => {
    test(name, async (context) => {
      if (!options.jobs) context.skip();
      await body();
    });
  };
  const pause = (value: QueuePause): Promise<void> =>
    subject.run(deployment, async (unit) => unit.pauses?.pause(value));
  const list = async (queue: string): Promise<readonly QueuePause[]> =>
    (await subject.read(deployment, async (unit) => unit.pauses?.list(queue))) ?? [];
  const resume = async (key: Pick<QueuePause, 'namespaceId' | 'queue' | 'scopeId'>) =>
    subject.run(deployment, async (unit) => unit.pauses?.resume(key));
  const keysOf = (rows: readonly QueuePause[]) =>
    rows.map((value) => [value.namespaceId, value.scopeId]);

  describe('the pauses store (S-121)', () => {
    tableCase('pause stores a row that list answers for its queue only', async () => {
      await pause(row({ queue: 'pairs-a' }));
      await pause(row({ queue: 'pairs-b', namespaceId: 'ns-1', scopeId: scopeOne }));
      expect(await list('pairs-a')).toEqual([row({ queue: 'pairs-a' })]);
      expect(await list('pairs-b')).toEqual([
        row({ queue: 'pairs-b', namespaceId: 'ns-1', scopeId: scopeOne }),
      ]);
      expect(await list('pairs-c')).toEqual([]);
    });

    tableCase('a second pause of one key replaces pausedBy, reason and pausedAt', async () => {
      const later = Temporal.Instant.from('2026-11-19T11:30:00.456Z');
      await pause(row({ queue: 'replaced' }));
      await pause(row({ queue: 'replaced', pausedBy: other, reason: 'again', pausedAt: later }));
      expect(await list('replaced')).toEqual([
        row({ queue: 'replaced', pausedBy: other, reason: 'again', pausedAt: later }),
      ]);
      const keyed = row({ queue: 'replaced', namespaceId: 'ns-1', scopeId: scopeOne });
      await pause(keyed);
      await pause({ ...keyed, reason: 'again' });
      expect(await list('replaced')).toHaveLength(2);
    });

    tableCase('resume removes exactly its key and answers whether a row was there', async () => {
      const keys = [
        { namespaceId: null, scopeId: null },
        { namespaceId: 'ns-1', scopeId: null },
        { namespaceId: null, scopeId: scopeOne },
        { namespaceId: 'ns-1', scopeId: scopeOne },
      ];
      for (const key of keys) await pause(row({ queue: 'resumed', ...key }));
      expect(await list('resumed')).toHaveLength(4);
      expect(await resume({ queue: 'resumed', namespaceId: 'ns-1', scopeId: null })).toBe(true);
      expect(keysOf(await list('resumed'))).toEqual([
        [null, null],
        [null, scopeOne],
        ['ns-1', scopeOne],
      ]);
      expect(await resume({ queue: 'resumed', namespaceId: 'ns-1', scopeId: null })).toBe(false);
      expect(await resume({ queue: 'other-queue', namespaceId: null, scopeId: null })).toBe(false);
      expect(await list('resumed')).toHaveLength(3);
    });

    tableCase('list orders rows by namespace then scope, nulls first', async () => {
      const rows = [
        { namespaceId: 'ns-2', scopeId: null },
        { namespaceId: 'ns-1', scopeId: scopeTwo },
        { namespaceId: null, scopeId: scopeTwo },
        { namespaceId: 'ns-1', scopeId: null },
        { namespaceId: null, scopeId: null },
        { namespaceId: 'ns-1', scopeId: scopeOne },
        { namespaceId: null, scopeId: scopeOne },
      ];
      for (const key of rows) await pause(row({ queue: 'ordered', ...key }));
      expect(keysOf(await list('ordered'))).toEqual([
        [null, null],
        [null, scopeOne],
        [null, scopeTwo],
        ['ns-1', null],
        ['ns-1', scopeOne],
        ['ns-1', scopeTwo],
        ['ns-2', null],
      ]);
    });

    tableCase(
      'listAll answers the rows of every queue in queue, namespace and scope order, null first, up to the limit; 0 and 10001 are refused',
      async () => {
        const rows = [
          { queue: 'q-list-b', namespaceId: null, scopeId: null },
          { queue: 'q-list-a', namespaceId: 'ns-2', scopeId: null },
          { queue: 'q-list-a', namespaceId: null, scopeId: scopeOne },
          { queue: 'q-list-a', namespaceId: null, scopeId: null },
          { queue: 'q-list-a', namespaceId: 'ns-1', scopeId: scopeOne },
        ];
        for (const key of rows) await pause(row(key));
        const listAll = (limit: number) =>
          subject.read(deployment, async (unit) => unit.pauses?.listAll(limit));
        expect(keysOf((await listAll(4)) ?? [])).toEqual([
          [null, null],
          [null, scopeOne],
          ['ns-1', scopeOne],
          ['ns-2', null],
        ]);
        expect((await listAll(4))?.map((value) => value.queue)).toEqual(Array(4).fill('q-list-a'));
        for (const limit of [0, 10_001]) {
          await expect(listAll(limit)).rejects.toMatchObject({
            kind: 'validation',
            code: 'core.malformed_request',
          });
        }
      },
    );

    test('only deployment-scope units have pauses', async () => {
      for (const scope of [tenantA, tenantB, backend, namespaceScope]) {
        expect(await subject.run(scope, async (unit) => unit.pauses)).toBeUndefined();
      }
      if (options.table) {
        expect(await subject.run(deployment, async (unit) => unit.pauses)).toBeDefined();
      }
    });
  });

  describe('the take leaves paused lanes out (S-121)', () => {
    const { take, enqueue, only, inputs, numbered } = jobStoreHelpers(subject);
    const takeNow = (pausedScopes?: readonly string[]) =>
      subject.run(namespaceScope, (unit) =>
        unit.jobs.take('commands', 'w1', {
          limit: 10,
          capabilitySets: [''],
          maxRevision: 100,
          leaseMs: 60_000,
          ...(pausedScopes === undefined ? {} : { pausedScopes }),
        }),
      );

    jobCase(
      'a take leaves the lanes of paused scopes out and takes the other scopes in the same call',
      async () => {
        await enqueue([numbered(1), numbered(2)], tenantA);
        await enqueue([numbered(3)], tenantB);
        const taken = await takeNow([tenantA.tenantId]);
        expect(inputs(taken.jobs)).toEqual([3]);
        expect(taken.skippedLanes).toBe(0);
        const rest = await take('w2');
        expect(inputs(rest).toSorted()).toEqual([1, 2]);
      },
    );

    jobCase('an absent or empty list pauses nothing', async () => {
      await enqueue([numbered(1)], tenantA);
      await enqueue([numbered(2)], tenantB);
      expect(inputs((await takeNow([])).jobs).toSorted()).toEqual([1, 2]);
      await enqueue([numbered(3)], tenantA);
      await enqueue([numbered(4)], tenantB);
      expect(inputs((await takeNow()).jobs).toSorted()).toEqual([3, 4]);
    });

    jobCase('paused lanes are not counted as skipped', async () => {
      await enqueue([numbered(1)], tenantA);
      await enqueue([numbered(2)], tenantB);
      const taken = await takeNow([tenantA.tenantId, tenantB.tenantId]);
      expect(taken.jobs).toEqual([]);
      expect(taken.skippedLanes).toBe(0);
    });

    jobCase('a paused job keeps its place, attempt and run time', async () => {
      const first = Temporal.Instant.from('2020-01-01T00:00:00Z');
      const second = Temporal.Instant.from('2020-01-02T00:00:00Z');
      await enqueue([numbered(1, { runAt: first }), numbered(2, { runAt: second })], tenantA);
      expect((await takeNow([tenantA.tenantId])).jobs).toEqual([]);
      const taken = only(await take('w1', { limit: 1 }));
      expect(inputs([taken])).toEqual([1]);
      expect(taken.attempt.attempt).toBe(1);
      expect(taken.runAt.toString()).toBe(first.toString());
    });
  });
}
