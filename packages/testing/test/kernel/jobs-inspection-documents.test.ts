import type { Carrier, StoredJobSpec } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { acmeScope, jobOf } from './support/worker-kit.ts';

const operator: Carrier = { transport: 'test', local: { inProcess: true } };

type Items = { readonly items: readonly Record<string, unknown>[]; readonly truncated?: boolean };

describe.each(['memory', 'pglite'] as const)(
  'the documents of the job queries on %s',
  (adapter) => {
    // Every case seeds its own queues, so each proves its point when it runs alone.
    const running = startTestRuntime(conformanceApp, {
      tenants: ['acme'],
      operators: true,
      adapter,
    });
    afterAll(async () => (await running).stop());

    async function setup() {
      const runtime = await running;
      const targets = {
        app: { adapter: runtime.adapter, namespace: runtime.namespace, scope: acmeScope(runtime) },
        control: { ...runtime.control, scope: { level: 'deployment' } as const },
      };
      type Where = keyof typeof targets;
      /** Enqueues a job of the fixture's spec in the app or the control namespace, at that one's scope. */
      const enqueue = (
        where: Where,
        over: Partial<StoredJobSpec> & { readonly queue: string },
      ): Promise<string> => {
        const { adapter, namespace, scope } = targets[where];
        return adapter.unit(namespace, scope as never, (unit) =>
          unit.jobs.enqueue(jobOf(runtime, { scope: scope as StoredJobSpec['scope'], ...over })),
        );
      };
      /** Takes up to `limit` jobs of `queue` in the app or the control namespace as worker w1. */
      const take = (where: Where, queue: string, limit: number) => {
        const { adapter, namespace } = targets[where];
        return adapter.unit(namespace, { level: 'namespace', reason: 'test' }, (unit) =>
          unit.jobs.take(queue, 'w1', {
            limit,
            capabilitySets: [''],
            maxRevision: 100,
            leaseMs: 60_000,
          }),
        );
      };
      const ok = async <T = Items>(action: string, input: unknown = {}): Promise<T> => {
        const outcome = await runtime.invoker.invoke<unknown, Record<string, unknown>>({
          action,
          input,
          carrier: operator,
          requestId: crypto.randomUUID(),
          signal: new AbortController().signal,
        });
        if (!outcome.ok) throw outcome.error;
        return outcome.value as T;
      };
      const explain = (id: string) =>
        ok<Record<string, unknown>>('core.jobExplanation', { id, namespace: runtime.namespace.id });
      return { runtime, enqueue, take, ok, explain };
    }

    test('a scheduled job explains with its due time', async () => {
      const { runtime, enqueue, explain } = await setup();
      // Whole milliseconds: PGlite keeps microseconds, so a finer instant would not come back equal.
      const runAt = Temporal.Instant.fromEpochMilliseconds(
        runtime.clock.now().epochMilliseconds + 6 * 3_600_000,
      );
      const id = await enqueue('app', { queue: 'docs-scheduled', runAt });
      expect(await explain(id)).toMatchObject({
        state: 'scheduled',
        waitingFor: null,
        dueAt: runAt.toString(),
        detail: `scheduled for ${runAt.toString()}`,
        job: { id, state: 'scheduled', runAt: runAt.toString() },
      });
    });

    test('a follower of a key explains as waiting behind that key', async () => {
      const { enqueue, explain } = await setup();
      const key = { value: 'docs-chain', onConflict: 'append' } as const;
      await enqueue('app', { queue: 'docs-waiting', key, ordering: 'fifo-per-key' });
      const follower = await enqueue('app', {
        queue: 'docs-waiting',
        key,
        ordering: 'fifo-per-key',
      });
      expect(await explain(follower)).toMatchObject({
        state: 'waiting',
        behindKey: 'docs-chain',
        detail: 'waits behind the earlier job of the key "docs-chain"',
        job: { id: follower, state: 'waiting', key: 'docs-chain' },
      });
    });

    test('a running job explains with its worker and lease, and lists them', async () => {
      const { enqueue, take, ok, explain } = await setup();
      const id = await enqueue('app', { queue: 'docs-running' });
      const taken = await take('app', 'docs-running', 1);
      expect(taken.jobs.map((job) => job.id)).toEqual([id]);
      const explained = await explain(id);
      expect(explained).toMatchObject({ state: 'running', worker: 'w1', waitingFor: null });
      const lease = explained.leaseUntil;
      expect(typeof lease).toBe('string');
      expect(explained.detail).toBe(`running on worker w1 with its lease until ${String(lease)}`);
      expect(explained.job).toMatchObject({
        id,
        state: 'running',
        worker: 'w1',
        leaseUntil: lease,
        attempt: 1,
      });
      const listed = await ok('core.jobList', { queue: 'docs-running', state: 'running' });
      expect(listed.items).toEqual([
        expect.objectContaining({ id, worker: 'w1', leaseUntil: lease, attempt: 1 }),
      ]);
    });

    test('a finished job and an unknown id explain as gone with their detail', async () => {
      const { runtime, enqueue, take, explain } = await setup();
      const id = await enqueue('app', { queue: 'docs-gone' });
      const [mine] = (await take('app', 'docs-gone', 1)).jobs;
      if (mine === undefined) throw new Error('the job was not taken');
      await runtime.adapter.unit(
        runtime.namespace,
        { level: 'namespace', reason: 'test' },
        (unit) => unit.jobs.complete(mine.attempt, 'w1', { kind: 'succeeded' }),
      );
      expect(await explain(id)).toMatchObject({
        state: 'gone',
        outcome: 'succeeded',
        detail: 'the job finished as succeeded; the queue keeps no row of it',
        job: null,
      });
      expect(await explain('9223372036854775807')).toMatchObject({
        state: 'gone',
        outcome: null,
        detail: 'the queue keeps no row of this job and no history of it',
        job: null,
      });
    });

    test('core.jobStats carries nextDueAt and core.jobLanes oldestDueAt as text', async () => {
      const { runtime, enqueue, ok } = await setup();
      const queue = 'docs-due';
      await enqueue('app', { queue, runAt: runtime.clock.now().add({ hours: 6 }) });
      await enqueue('app', { queue });
      const stats = await ok('core.jobStats', { queue });
      expect(stats.items).toHaveLength(1);
      expect(typeof stats.items[0]?.nextDueAt).toBe('string');
      const lanes = await ok('core.jobLanes', { queue });
      expect(lanes.items).toHaveLength(1);
      expect(typeof lanes.items[0]?.oldestDueAt).toBe('string');
    });

    test('core.jobLanes of equal due across namespaces: the lane that runs more leads, then the one that queues more', async () => {
      const { runtime, enqueue, take, ok } = await setup();
      const appNs = runtime.namespace.id;
      const controlNs = runtime.control.namespace.id;
      const order = async (queue: string) =>
        (await ok('core.jobLanes', { queue })).items.map((item) => item.namespace);
      // running decides: control due 1 running 1, app due 1 running 0; then app due 1 running 2.
      await enqueue('control', { queue: 'docs-tie' });
      await enqueue('control', { queue: 'docs-tie' });
      await take('control', 'docs-tie', 1);
      await enqueue('app', { queue: 'docs-tie' });
      expect(await order('docs-tie')).toEqual([controlNs, appNs]);
      await enqueue('app', { queue: 'docs-tie' });
      await enqueue('app', { queue: 'docs-tie' });
      await take('app', 'docs-tie', 2);
      expect(await order('docs-tie')).toEqual([appNs, controlNs]);
      // queued decides: due 1 and running 0 on both; control queues 2, then app queues 3.
      const later = runtime.clock.now().add({ hours: 6 });
      await enqueue('control', { queue: 'docs-tie-queued' });
      await enqueue('control', { queue: 'docs-tie-queued', runAt: later });
      await enqueue('app', { queue: 'docs-tie-queued' });
      expect(await order('docs-tie-queued')).toEqual([controlNs, appNs]);
      await enqueue('app', { queue: 'docs-tie-queued', runAt: later });
      await enqueue('app', { queue: 'docs-tie-queued', runAt: later });
      expect(await order('docs-tie-queued')).toEqual([appNs, controlNs]);
    });

    test('a listed job shows its priority, group, dead-letter queue, lineage and creation time', async () => {
      const { runtime, enqueue, ok } = await setup();
      // Whole milliseconds: PGlite keeps microseconds.
      const createdAt = Temporal.Instant.fromEpochMilliseconds(
        runtime.clock.now().epochMilliseconds - 3_600_000,
      );
      const origin = crypto.randomUUID();
      const id = await enqueue('app', {
        queue: 'docs-meta',
        priority: 'high',
        group: { id: 'docs-group', concurrency: 2 },
        deadLetter: 'docs-parking',
        causation: { lineage: { depth: 2, origin } },
        createdAt,
      });
      const listed = await ok('core.jobList', { queue: 'docs-meta', state: 'available' });
      expect(listed.items).toEqual([
        expect.objectContaining({
          id,
          kind: 'action',
          priority: 'high',
          group: 'docs-group',
          deadLetter: 'docs-parking',
          lineage: { depth: 2, origin },
          createdAt: createdAt.toString(),
        }),
      ]);
    });

    test('an effect job shows its executor and effect id, a deadline job core.deadline and its effect id', async () => {
      const { enqueue, ok } = await setup();
      const effect = crypto.randomUUID();
      const deadline = crypto.randomUUID();
      const executorJob = await enqueue('app', {
        queue: 'docs-effects',
        kind: 'effect',
        run: { executor: 'mail.send', effect },
      });
      const deadlineJob = await enqueue('app', {
        queue: 'docs-effects',
        kind: 'effect',
        run: { effectDeadline: deadline },
      });
      const listed = await ok('core.jobList', { queue: 'docs-effects', state: 'available' });
      expect(listed.items).toEqual([
        expect.objectContaining({
          id: executorJob,
          kind: 'effect',
          runs: 'mail.send',
          effectId: effect,
        }),
        expect.objectContaining({
          id: deadlineJob,
          kind: 'effect',
          runs: 'core.deadline',
          effectId: deadline,
        }),
      ]);
    });

    test('a kernel deadline in the timers queue shows core.deadline as its module and the effect id as its key', async () => {
      const { runtime, enqueue, ok } = await setup();
      const effect = crypto.randomUUID();
      const id = await enqueue('app', {
        queue: 'timers',
        kind: 'effect',
        run: { effectDeadline: effect },
        runAt: runtime.clock.now().add({ hours: 6 }),
        key: { value: `core.deadline:${effect}`, onConflict: 'keep' },
      });
      const listed = await ok('core.jobList', { queue: 'timers', state: 'scheduled', limit: 1000 });
      expect(listed.items.find((item) => item.id === id)).toMatchObject({
        kind: 'effect',
        runs: 'core.deadline',
        effectId: effect,
        module: 'core.deadline',
        key: effect,
      });
    });

    test('core.jobStats carries the earliest runAt as nextDueAt and core.jobLanes the oldest due runAt as oldestDueAt', async () => {
      const { runtime, enqueue, ok } = await setup();
      // Whole milliseconds: PGlite keeps microseconds. The runtime runs on the system clock, so
      // every instant is set here from one reading of it.
      const now = runtime.clock.now().epochMilliseconds;
      const at = (hours: number) => Temporal.Instant.fromEpochMilliseconds(now + hours * 3_600_000);
      await enqueue('app', { queue: 'docs-next-due', runAt: at(7) });
      await enqueue('app', { queue: 'docs-next-due', runAt: at(6) });
      const stats = await ok('core.jobStats', { queue: 'docs-next-due' });
      expect(stats.items.map((item) => item.nextDueAt)).toEqual([at(6).toString()]);
      await enqueue('app', { queue: 'docs-oldest-due', runAt: at(-1) });
      await enqueue('app', { queue: 'docs-oldest-due', runAt: at(-2) });
      const lanes = await ok('core.jobLanes', { queue: 'docs-oldest-due' });
      expect(lanes.items.map((item) => item.oldestDueAt)).toEqual([at(-2).toString()]);
    });
  },
);
