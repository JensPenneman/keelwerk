import type { StorageScope, Unit } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import { jobStoreHelpers } from './job-store-helpers.ts';

const { tenantA, tenantB } = conformanceScopes;
const namespaceScope = { level: 'namespace', reason: 'conformance' } as const;
const hourLease = { limit: 1, leaseMs: 3_600_000 };

/**
 * The reach of the operator reads of the job store (21.9): `scopeIds` of `JobStore.stats` keep the
 * lanes, jobs and history rows of those scopes and never widen a tenant unit's reach, and a state
 * filter, a queue filter or a foreign scope never answers a finished job by id, against the job
 * store of every adapter.
 */
export function jobInspectScopeCases(
  subject: Pick<ConformanceSubject, 'run' | 'read' | 'clock'>,
): void {
  const { enqueue, take, finish, only, numbered } = jobStoreHelpers(subject);
  const inspect = (query: Omit<Parameters<Unit['jobs']['inspect']>[0], 'limit'>) =>
    subject.read(namespaceScope, (unit) => unit.jobs.inspect({ limit: 100, ...query }));
  const stats = (scope: StorageScope, scopeIds?: readonly string[]) =>
    subject.read(scope, (unit) => unit.jobs.stats('commands', scopeIds));

  test('stats from a tenant unit: scope ids never widen its reach', async () => {
    await enqueue([numbered(1)], tenantA);
    await enqueue([numbered(2)], tenantB);
    expect(await stats(tenantA)).toMatchObject([{ queued: 1 }]);
    expect(await stats(tenantA, [tenantB.tenantId])).toEqual([]);
    expect(await stats(tenantA, [tenantA.tenantId, tenantB.tenantId])).toMatchObject([
      { queued: 1 },
    ]);
    expect(await stats(tenantA, [])).toEqual([]);
  });

  test('stats scope ids keep only the history rows of those scopes in the mean run time', async () => {
    const { clock } = subject;
    if (clock === undefined) throw new Error('the stats case needs a movable clock');
    await enqueue([numbered(1)], tenantA);
    const slow = only(await take('w1', hourLease));
    clock.advance(200_000);
    expect(await finish(slow, 'w1', { kind: 'succeeded' })).toBe(true);
    await enqueue([numbered(2)], tenantB);
    const quick = only(await take('w1', hourLease));
    expect(await finish(quick, 'w1', { kind: 'succeeded' })).toBe(true);
    const [ofB] = await stats(namespaceScope, [tenantB.tenantId]);
    const [ofA] = await stats(namespaceScope, [tenantA.tenantId]);
    expect(ofB?.meanRunSeconds ?? -1).toBeLessThan(10);
    expect(ofA?.meanRunSeconds ?? -1).toBeGreaterThan(150);
  });

  test("tenant units read no other tenant's lanes or stats", async () => {
    await enqueue([numbered(1)], tenantB);
    expect(await subject.read(tenantA, (unit) => unit.jobs.lanes({ limit: 10 }))).toEqual([]);
    expect(await stats(tenantA)).toEqual([]);
  });

  test('an empty states list answers nothing, also with an id', async () => {
    const [id] = await enqueue([numbered(1)], tenantA);
    expect(await inspect({ states: [] })).toEqual([]);
    expect(await inspect({ id: id ?? '1', states: [] })).toEqual([]);
  });

  test('a kept job asked by id with another queue answers nothing', async () => {
    const [id] = await enqueue([numbered(1)], tenantA);
    expect(await inspect({ id: id ?? '1', queue: 'timers' })).toEqual([]);
    expect(await inspect({ id: id ?? '1', queue: 'commands' })).toHaveLength(1);
  });

  test('a finished job by id: only its own tenant reads it, and no queue or state filter answers it', async () => {
    await enqueue([numbered(1)], tenantB);
    const job = only(await take('w1', { limit: 1 }));
    expect(await finish(job, 'w1', { kind: 'succeeded' })).toBe(true);
    const byId = (scope: StorageScope) =>
      subject.read(scope, (unit) => unit.jobs.inspect({ id: job.id, limit: 1 }));
    expect(await byId(tenantA)).toEqual([]);
    expect(await byId(tenantB)).toHaveLength(1);
    expect(await inspect({ id: job.id, queue: 'timers' })).toEqual([]);
    expect(await inspect({ id: job.id, states: ['dead'] })).toEqual([]);
  });
}
