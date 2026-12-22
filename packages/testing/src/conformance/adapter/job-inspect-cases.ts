import type { JobOutcome, JobRecord, KeptJob, WireError } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import { jobStoreHelpers } from './job-store-helpers.ts';

const { tenantA, tenantB } = conformanceScopes;
const namespaceScope = { level: 'namespace', reason: 'conformance' } as const;
const unavailable: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};
const dead: JobOutcome = { kind: 'dead', error: unavailable };

type Subject = Pick<ConformanceSubject, 'run' | 'read' | 'clock'>;
type Kit = ReturnType<typeof inspectKit>;

function inspectKit(subject: Subject) {
  const now = (): Temporal.Instant => subject.clock?.now() ?? Temporal.Now.instant();
  const { take, enqueue, finish, only, numbered } = jobStoreHelpers(subject);
  const appended = (n: number) =>
    numbered(n, { key: { value: 'chain', onConflict: 'append' }, ordering: 'fifo-per-key' });
  const inspect = (query: {
    readonly id?: string;
    readonly queue?: string;
    readonly states?: readonly KeptJob['state'][];
    readonly limit?: number;
  }) => subject.read(namespaceScope, (unit) => unit.jobs.inspect({ limit: 100, ...query }));
  const idsOf = (records: readonly JobRecord[]): readonly number[] =>
    records.map((record) => Number(record.id));
  const ascending = (ids: readonly number[]): readonly number[] => [...ids].sort((a, b) => a - b);
  const keptOf = (record: JobRecord | undefined) => {
    if (record?.kept == null) throw new Error('expected a kept job');
    return record.kept;
  };
  return {
    now,
    take,
    enqueue,
    finish,
    only,
    numbered,
    appended,
    inspect,
    idsOf,
    ascending,
    keptOf,
  };
}

function inspectReadCases(kit: Kit): void {
  const {
    enqueue,
    take,
    finish,
    only,
    numbered,
    appended,
    inspect,
    idsOf,
    ascending,
    keptOf,
    now,
  } = kit;
  test('inspect answers kept jobs of a queue in id order without their input', async () => {
    await enqueue([
      numbered(1, {
        causation: { commandId: 'c1', actor: { kind: 'user', id: 'u1', via: 'conf' } },
      }),
      numbered(2),
      numbered(3, { queue: 'timers' }),
      numbered(4),
    ]);
    const records = await inspect({ queue: 'commands' });
    expect(records).toHaveLength(3);
    expect(idsOf(records)).toEqual(ascending(idsOf(records)));
    const first = keptOf(records[0]);
    expect(first.state).toBe('available');
    expect(first.run).toEqual({ action: 'a' });
    expect(first.causation).toEqual({ commandId: 'c1' });
    expect(first.principal).toEqual({ resolver: 'system', principalId: 'p' });
    expect(first.build).toEqual({ id: 'b1', revision: 1 });
    expect(first.attempt).toBe(0);
    expect(first.worker).toBeNull();
    expect(JSON.stringify(records)).not.toContain('"input"');
    expect(JSON.stringify(records)).not.toContain('"actor"');
    expect(await inspect({})).toHaveLength(4);
    expect((await inspect({ queue: 'timers' })).map((record) => record.queue)).toEqual(['timers']);
  });

  test('inspect filters by states and stops at the limit', async () => {
    await enqueue([
      numbered(1),
      numbered(2, { runAt: now().add({ hours: 1 }) }),
      appended(3),
      appended(4),
    ]);
    const stateOf = async (states: readonly KeptJob['state'][]) =>
      (await inspect({ states })).map((record) => keptOf(record).state);
    expect(await stateOf(['scheduled'])).toEqual(['scheduled']);
    expect((await stateOf(['available', 'waiting'])).sort()).toEqual([
      'available',
      'available',
      'waiting',
    ]);
    expect(await stateOf(['dead'])).toEqual([]);
    expect(await inspect({ limit: 2 })).toHaveLength(2);
    const all = await inspect({});
    expect(idsOf(await inspect({ limit: 2 }))).toEqual(idsOf(all).slice(0, 2));
  });

  test("inspect by id answers lane and group counters, and a running job's worker, attempt and lease", async () => {
    await enqueue([
      numbered(1, { group: { id: 'g1', concurrency: 2 }, priority: 'high', laneCap: 7 }),
    ]);
    const job = only(await take('w1', { limit: 1 }));
    const [record] = await inspect({ id: job.id });
    const kept = keptOf(record);
    expect(record?.id).toBe(job.id);
    expect(kept.state).toBe('running');
    expect(kept.worker).toBe('w1');
    expect(kept.attempt).toBe(1);
    expect(kept.leaseUntil).not.toBeNull();
    expect(kept.startedAt).not.toBeNull();
    expect(kept.lane).toMatchObject({ capabilities: [], priority: 'high', cap: 7, running: 1 });
    expect(kept.group).toMatchObject({
      id: 'g1',
      concurrency: 2,
      running: 1,
      blockedUntil: null,
    });
    expect(record?.finished).toBeNull();
  });

  test('a dead letter has its kept row and its dead history row with the error', async () => {
    await enqueue([numbered(1, { deadLetter: 'conf.dead' })]);
    const job = only(await take('w1', { limit: 1 }));
    expect(await finish(job, 'w1', dead)).toBe(true);
    const [record] = await inspect({ id: job.id });
    expect(keptOf(record)).toMatchObject({
      state: 'dead',
      deadLetter: 'conf.dead',
      attempt: 1,
      worker: null,
    });
    expect(record?.finished).toMatchObject({
      outcome: 'dead',
      attempts: 1,
      error: { code: 'core.unavailable', message: 'down' },
    });
    expect((await inspect({ states: ['dead'] })).map((row) => row.id)).toEqual([job.id]);
  });

  test('inspect by id of a finished job answers its history row only; an unknown id answers nothing', async () => {
    await enqueue([numbered(1)]);
    const job = only(await take('w1', { limit: 1 }));
    expect(await finish(job, 'w1', { kind: 'succeeded' })).toBe(true);
    const records = await inspect({ id: job.id });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: job.id,
      queue: 'commands',
      kind: 'action',
      kept: null,
      finished: { outcome: 'succeeded', attempts: 1, error: null },
    });
    expect(await inspect({})).toEqual([]);
    expect(await inspect({ id: '987654' })).toEqual([]);
  });
}

function inspectScopeCases(subject: Subject, kit: Kit): void {
  const { enqueue, numbered, inspect } = kit;
  test('a tenant unit inspects only its own scope; a namespace unit every scope', async () => {
    await enqueue([numbered(1), numbered(2)], tenantA);
    await enqueue([numbered(3)], tenantB);
    const own = await subject.read(tenantA, (unit) => unit.jobs.inspect({ limit: 10 }));
    expect(own.map((record) => record.scopeId)).toEqual([tenantA.tenantId, tenantA.tenantId]);
    const other = await subject.read(tenantB, (unit) => unit.jobs.inspect({ limit: 10 }));
    expect(other.map((record) => record.scopeId)).toEqual([tenantB.tenantId]);
    const every = await inspect({});
    expect(new Set(every.map((record) => record.scopeId))).toEqual(
      new Set([tenantA.tenantId, tenantB.tenantId]),
    );
    const [foreign] = other;
    if (foreign === undefined) throw new Error('expected a job of tenant B');
    expect(
      await subject.read(tenantA, (unit) => unit.jobs.inspect({ id: foreign.id, limit: 1 })),
    ).toEqual([]);
  });

  test.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['past 10000', 10_001],
    ['not a number', Number.NaN],
  ])('inspect and lanes refuse a limit that is %s as validation', async (_name, limit) => {
    await expect(
      subject.read(namespaceScope, (unit) => unit.jobs.inspect({ limit })),
    ).rejects.toMatchObject({ kind: 'validation', code: 'core.malformed_request' });
    await expect(
      subject.read(namespaceScope, (unit) => unit.jobs.lanes({ limit })),
    ).rejects.toMatchObject({ kind: 'validation', code: 'core.malformed_request' });
    expect(
      await subject.read(namespaceScope, (unit) => unit.jobs.inspect({ limit: 10_000 })),
    ).toEqual([]);
  });

  test.each(['0', '01', 'abc', '9223372036854775808'])(
    'inspect refuses an id that is no job id: %s',
    async (id) => {
      await expect(inspect({ id })).rejects.toMatchObject({
        kind: 'validation',
        code: 'core.malformed_request',
      });
    },
  );

  test('inspect answers [] for the largest job id', async () => {
    expect(await inspect({ id: '9223372036854775807' })).toEqual([]);
  });
}

function laneAndStatsCases(subject: Subject, kit: Kit): void {
  const { now, take, enqueue, finish, only, numbered } = kit;
  test('lanes answer the busiest first with running, due, queued and dead', async () => {
    await enqueue([numbered(1, { priority: 'high' }), numbered(2, { priority: 'high' })], tenantA);
    const running = only(await take('w1', { limit: 1 }));
    await enqueue([numbered(3), numbered(4)], tenantA);
    await enqueue(
      [numbered(5), numbered(6), numbered(7), numbered(8, { runAt: now().add({ hours: 1 }) })],
      tenantB,
    );
    const lanes = () => subject.read(namespaceScope, (unit) => unit.jobs.lanes({ limit: 100 }));
    const first = await lanes();
    expect(
      first.map((lane) => [
        lane.scopeId,
        lane.priority,
        lane.due,
        lane.running,
        lane.queued,
        lane.dead,
      ]),
    ).toEqual([
      [tenantB.tenantId, 'normal', 3, 0, 4, 0],
      [tenantA.tenantId, 'normal', 2, 0, 2, 0],
      [tenantA.tenantId, 'high', 1, 1, 1, 0],
    ]);
    expect(first[0]).toMatchObject({ queue: 'commands', capabilities: [], cap: 10 });
    expect(first[0]?.oldestDueAt).not.toBeNull();
    expect(await finish(running, 'w1', dead)).toBe(true);
    expect((await lanes()).find((lane) => lane.dead === 1)).toMatchObject({
      priority: 'high',
      running: 0,
      queued: 1,
    });
    expect(
      await subject.read(namespaceScope, (unit) => unit.jobs.lanes({ limit: 2 })),
    ).toHaveLength(2);
    expect(
      await subject.read(namespaceScope, (unit) => unit.jobs.lanes({ queue: 'timers', limit: 10 })),
    ).toEqual([]);
    const own = await subject.read(tenantB, (unit) => unit.jobs.lanes({ limit: 10 }));
    expect(own.map((lane) => lane.scopeId)).toEqual([tenantB.tenantId]);
  });

  test('stats count dead letters, and scopeIds keep only those scopes (an empty list: none)', async () => {
    await enqueue([numbered(1)], tenantA);
    const job = only(await take('w1', { limit: 1 }));
    expect(await finish(job, 'w1', dead)).toBe(true);
    await enqueue([numbered(2)], tenantB);
    const stats = (scopeIds?: readonly string[]) =>
      subject.read(namespaceScope, (unit) => unit.jobs.stats('commands', scopeIds));
    expect(await stats()).toMatchObject([{ dead: 1, queued: 1 }]);
    expect(await stats([tenantA.tenantId])).toMatchObject([{ dead: 1, queued: 0 }]);
    expect(await stats([tenantB.tenantId])).toMatchObject([{ dead: 0, queued: 1 }]);
    expect(await stats([])).toEqual([]);
  });
}

/**
 * The operator reads of the job store (21.9): `JobStore.inspect` (kept rows with their history row,
 * never an input), `JobStore.lanes` and the dead letters and scope filter of `JobStore.stats`,
 * against the job store of every adapter.
 */
export function jobInspectCases(subject: Subject): void {
  const kit = inspectKit(subject);
  inspectReadCases(kit);
  inspectScopeCases(subject, kit);
  laneAndStatsCases(subject, kit);
}
