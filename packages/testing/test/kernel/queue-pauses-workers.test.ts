import type { QueuePause, Scope } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testOperator } from '../../src/harness/test-operator.ts';
import {
  firstCommandId,
  numbered as numberedFor,
  pauseOn,
  pausesOf,
  recording,
  resumeOn,
  slots,
} from './support/queue-pauses-kit.ts';
import {
  acmeScope,
  askCloseAll,
  enqueueAll,
  jobOf,
  lendBook,
  lines,
  ownQueue,
  settleQueue,
  startWatched,
  workerStart,
} from './support/worker-kit.ts';

const log = lines();
const { runtime } = await startWatched({ logger: log.logger });
const working = await startWatched({ workers: true });
const stored = await startTestRuntime(conformanceApp, {
  adapter: 'pglite',
  tenants: ['acme'],
  operators: true,
  clock: { now: () => workerStart },
  workers: true,
});
afterAll(async () => {
  await runtime.stop();
  await working.runtime.stop();
  await stored.stop(1000);
});

const numbered = (queue: string, n: number, over: Record<string, unknown> = {}) =>
  numberedFor(runtime, queue, n, over);

describe('the workers honour the pauses (S-121)', () => {
  test("the runtime's workers take nothing from a paused queue until it is resumed", async () => {
    const { runtime: target, spy } = working;
    await lendBook(target, 'Dune');
    await pauseOn(target, 'commands');
    const accepted = await askCloseAll(target, firstCommandId, testOperator('olive'));
    expect(accepted.ok).toBe(true);
    await target.drainJobs();
    const receipt = () =>
      target.adapter.unit(target.namespace, acmeScope(target), (unit) =>
        unit.receipts.get(firstCommandId),
      );
    expect((await receipt())?.status).toBe('accepted');
    expect(spy.takes.filter((take) => take.queue === 'commands' && take.jobs.length > 0)).toEqual(
      [],
    );
    await resumeOn(target, 'commands');
    expect(await target.drainJobs()).toBe(1);
    expect((await receipt())?.status).toBe('completed');
  });

  test('a pause stored in a PGlite control store holds the commands queue until it is resumed', async () => {
    await lendBook(stored, 'Dune');
    await pauseOn(stored, 'commands');
    expect((await askCloseAll(stored, firstCommandId, testOperator('olive'))).ok).toBe(true);
    await stored.drainJobs();
    const receipt = () =>
      stored.adapter.unit(stored.namespace, acmeScope(stored), (unit) =>
        unit.receipts.get(firstCommandId),
      );
    expect((await receipt())?.status).toBe('accepted');
    expect(await pausesOf(stored, 'commands')).toHaveLength(1);
    await resumeOn(stored, 'commands');
    expect(await stored.drainJobs()).toBe(1);
    expect((await receipt())?.status).toBe('completed');
    expect(await pausesOf(stored, 'commands')).toEqual([]);
  });

  test('a null namespace pauses a namespace the row does not name; a pause of the control namespace does not', async () => {
    const queue = ownQueue(runtime);
    const everywhere = recording();
    const elsewhere = recording();
    await queue.work('q-null', everywhere.handler, slots);
    await queue.work('q-control', elsewhere.handler, slots);
    await pauseOn(runtime, 'q-null');
    await pauseOn(runtime, 'q-control', { namespace: runtime.control.namespace.id });
    await enqueueAll(runtime, queue, [numbered('q-null', 1), numbered('q-control', 2)]);
    await settleQueue(queue);
    expect(everywhere.ran).toEqual([]);
    expect(elsewhere.ran.map((job) => job.input)).toEqual([2]);
    await resumeOn(runtime, 'q-null');
    await settleQueue(queue);
    expect(everywhere.ran.map((job) => job.input)).toEqual([1]);
  });

  test('a scope pause leaves other scopes of the namespace to be taken', async () => {
    const queue = ownQueue(runtime);
    const seen = recording();
    await queue.work('q-scope', seen.handler, slots);
    const other: Scope = {
      level: 'tenant',
      backendId: runtime.backendId,
      tenantId: '00000000-0000-4000-8000-0000000000e1',
    };
    await pauseOn(runtime, 'q-scope', { scopeId: runtime.tenants.acme.id });
    await enqueueAll(runtime, queue, [numbered('q-scope', 1)]);
    await runtime.adapter.unit(runtime.namespace, other, async (unit) => {
      await unit.jobs.enqueue(
        jobOf(runtime, {
          queue: 'q-scope',
          scope: other,
          run: { action: 'loans.closeAll', input: 2 },
        }),
      );
    });
    await settleQueue(queue);
    expect(seen.ran.map((job) => job.input)).toEqual([2]);
    await resumeOn(runtime, 'q-scope', { scopeId: runtime.tenants.acme.id });
    await settleQueue(queue);
    expect(seen.ran.map((job) => job.input)).toEqual([2, 1]);
  });

  test('a job taken before the pause runs to its end', async () => {
    const queue = ownQueue(runtime);
    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    let finished = 0;
    await queue.work(
      'q-running',
      async () => {
        started.resolve();
        await release.promise;
        finished += 1;
      },
      slots,
    );
    await enqueueAll(runtime, queue, [numbered('q-running', 1)]);
    queue.probe.wake();
    await started.promise;
    await pauseOn(runtime, 'q-running');
    release.resolve();
    await queue.probe.idle();
    expect(finished).toBe(1);
    await resumeOn(runtime, 'q-running');
  });

  test('a pause holds from the next sweep and is read once per sweep', async () => {
    let calls = 0;
    let rows: readonly QueuePause[] = [];
    const queue = ownQueue(runtime, {
      pauses: {
        list: async () => {
          calls += 1;
          return rows;
        },
      },
    });
    const seen = recording();
    await queue.work('q-sweep', seen.handler, slots);
    await settleQueue(queue);
    const before = calls;
    queue.probe.wake();
    await queue.probe.idle();
    expect(calls - before).toBe(1);
    rows = [
      {
        namespaceId: null,
        queue: 'q-sweep',
        scopeId: null,
        pausedBy: { kind: 'operator', id: 'op', via: 'core.operator' },
        reason: 'x',
        pausedAt: runtime.clock.now(),
      },
    ];
    await enqueueAll(runtime, queue, [numbered('q-sweep', 1)]);
    await settleQueue(queue);
    const paused = calls;
    queue.probe.wake();
    await queue.probe.idle();
    expect(calls - paused).toBe(1);
    expect(seen.ran).toEqual([]);
    rows = [];
    await settleQueue(queue);
    expect(seen.ran.map((job) => job.input)).toEqual([1]);
  });

  test('a pause stored while a backlog keeps the sweep taking holds from the next round', async () => {
    // The pause is stored while the first job runs; the queue keeps taking until a round reads it.
    let pauseStored = false;
    let resumed = false;
    const pauseRow: QueuePause = {
      namespaceId: null,
      queue: 'q-backlog',
      scopeId: null,
      pausedBy: { kind: 'operator', id: 'op', via: 'core.operator' },
      reason: 'x',
      pausedAt: runtime.clock.now(),
    };
    const queue = ownQueue(runtime, {
      pauses: { list: async () => (pauseStored && !resumed ? [pauseRow] : []) },
      // One lane a take: every round takes one job and the sweep goes on while the backlog lasts.
      takeLanes: { 'q-backlog': 1 },
    });
    const seen = recording();
    // More slots than jobs: the sweep never stops at saturation, only at an empty take or a pause.
    await queue.work(
      'q-backlog',
      async (job) => {
        pauseStored = true;
        await seen.handler(job);
      },
      { ...slots, slots: 8 },
    );
    // One job in each of six scopes, so that a take with one lane returns one job a round.
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const scope: Scope = {
        level: 'tenant',
        backendId: runtime.backendId,
        tenantId: `00000000-0000-4000-8000-0000000000f${n}`,
      };
      await runtime.adapter.unit(runtime.namespace, scope, async (unit) => {
        await unit.jobs.enqueue(
          jobOf(runtime, {
            queue: 'q-backlog',
            scope,
            run: { action: 'loans.closeAll', input: n },
          }),
        );
      });
    }
    await settleQueue(queue);
    expect(seen.ran.map((job) => job.input)).toHaveLength(1);
    resumed = true;
    await settleQueue(queue);
    expect(seen.ran.map((job) => job.input).toSorted()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test('a paused job keeps place, attempt count and timers', async () => {
    const t0 = runtime.clock.now();
    const timer = t0.add({ minutes: 10 });
    const queue = ownQueue(runtime);
    const seen = recording();
    await queue.work('q-keep', seen.handler, slots);
    await pauseOn(runtime, 'q-keep');
    await enqueueAll(runtime, queue, [
      numbered('q-keep', 1),
      numbered('q-keep', 2, { runAt: timer }),
    ]);
    await settleQueue(queue);
    await runtime.advanceTo(t0.add({ minutes: 20 }));
    await settleQueue(queue);
    expect(seen.ran).toEqual([]);
    await resumeOn(runtime, 'q-keep');
    await settleQueue(queue);
    expect(seen.ran).toEqual([
      { input: 1, attempt: 1, runAt: t0.toString() },
      { input: 2, attempt: 1, runAt: timer.toString() },
    ]);
  });

  test('a failed pause read takes nothing and is logged', async () => {
    const queue = ownQueue(runtime, {
      pauses: {
        list: async () => {
          throw new Error('the control store is down');
        },
      },
    });
    const seen = recording();
    await queue.work('q-failing', seen.handler, slots);
    await enqueueAll(runtime, queue, [numbered('q-failing', 1)]);
    await settleQueue(queue);
    expect(seen.ran).toEqual([]);
    expect(log.errors).toContain('a sweep of the queue failed');
  });
});
