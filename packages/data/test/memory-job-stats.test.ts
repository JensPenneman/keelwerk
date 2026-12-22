import type { Scope, StorageScope } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { jobSpec } from './support/job-spec.ts';
import type { MemoryFixture } from './support/memory-fixture.ts';
import { openMemory } from './support/memory-fixture.ts';
import { namespaceScope } from './support/namespace-scope.ts';
import { tenantScope } from './support/tenant-scope.ts';
import { tenantTwo } from './support/tenant-two.ts';

const two = tenantTwo.level === 'tenant' ? tenantTwo.tenantId : '';

const request = {
  limit: 10,
  capabilitySets: [''],
  maxRevision: 100,
  leaseMs: 3_600_000,
};

/** Enqueues one job in the scope, runs it for the given seconds and completes it. */
async function runFor(
  memory: MemoryFixture,
  scope: StorageScope,
  queue: string,
  seconds: number,
  capability?: readonly string[],
): Promise<void> {
  await memory.run(scope, (unit) =>
    unit.jobs.enqueue(
      jobSpec({ queue, scope: scope as Scope, ...(capability ? { capability } : {}) }),
    ),
  );
  const capabilitySets = [capability?.join(',') ?? ''];
  const { jobs } = await memory.run(namespaceScope, (unit) =>
    unit.jobs.take(queue, 'w1', { ...request, capabilitySets }),
  );
  memory.clock.advance(seconds * 1000);
  const attempt = jobs[0]?.attempt ?? { jobId: '', attempt: 0 };
  await memory.run(namespaceScope, (unit) =>
    unit.jobs.complete(attempt, 'w1', { kind: 'succeeded' }),
  );
}

const stats = (memory: MemoryFixture, queue?: string, scopeIds?: readonly string[]) =>
  memory.read(namespaceScope, (unit) => unit.jobs.stats(queue, scopeIds));

// The mean equals the postgres statement's per-queue average (job-stats-statement.ts, `ran`).
describe('memory job stats mean run time', () => {
  test('two scopes with runs of 10 s and 30 s on one queue give 20 s, not 30 s', async () => {
    const memory = openMemory();
    await runFor(memory, tenantScope, 'commands', 10);
    await runFor(memory, tenantTwo, 'commands', 30);
    const rows = await stats(memory, 'commands');
    expect(rows.map((row) => row.meanRunSeconds)).toEqual([20]);
  });

  test('the mean weighs every run, not every scope: 10 s, 10 s and 40 s give 20 s, not 25 s', async () => {
    const memory = openMemory();
    await runFor(memory, tenantScope, 'commands', 10);
    await runFor(memory, tenantScope, 'commands', 10);
    await runFor(memory, tenantTwo, 'commands', 40);
    const rows = await stats(memory, 'commands');
    expect(rows.map((row) => row.meanRunSeconds)).toEqual([20]);
  });

  test('a job cancelled before it started does not count in the mean', async () => {
    const memory = openMemory();
    await memory.run(tenantScope, (unit) =>
      unit.jobs.enqueue(jobSpec({ key: { value: 'k', onConflict: 'keep' } })),
    );
    expect(await memory.run(tenantScope, (unit) => unit.jobs.cancel('commands', 'k'))).toBe(1);
    await runFor(memory, tenantScope, 'commands', 10);
    const rows = await stats(memory, 'commands');
    expect(rows.map((row) => row.meanRunSeconds)).toEqual([10]);
  });

  test('every class of the queue carries its one mean, also a class whose scope never ran a job', async () => {
    const memory = openMemory();
    await memory.run(tenantScope, (unit) => unit.jobs.enqueue(jobSpec()));
    await runFor(memory, tenantTwo, 'commands', 30, ['gpu']);
    const rows = await stats(memory, 'commands');
    expect(rows.map((row) => [row.capabilities, row.meanRunSeconds])).toEqual([
      [[], 30],
      [['gpu'], 30],
    ]);
  });

  test('a scope id filter keeps only the histories of those scopes', async () => {
    const memory = openMemory();
    await runFor(memory, tenantScope, 'commands', 10);
    await runFor(memory, tenantTwo, 'commands', 30);
    const rows = await stats(memory, 'commands', [two]);
    expect(rows.map((row) => row.meanRunSeconds)).toEqual([30]);
  });

  test('a queue without history gives 0', async () => {
    const memory = openMemory();
    await runFor(memory, tenantScope, 'commands', 10);
    await memory.run(tenantScope, (unit) => unit.jobs.enqueue(jobSpec({ queue: 'timers' })));
    const rows = await stats(memory, 'timers');
    expect(rows.map((row) => row.meanRunSeconds)).toEqual([0]);
  });
});
