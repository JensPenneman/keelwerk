import type { Carrier, StoredJobSpec } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { acmeScope, jobOf } from './support/worker-kit.ts';

const operator: Carrier = { transport: 'test', local: { inProcess: true } };

type Items = { readonly items: readonly Record<string, unknown>[]; readonly truncated?: boolean };

describe.each(['memory', 'pglite'] as const)('the answers of the job queries on %s', (adapter) => {
  // Every case seeds its own queues, so each proves its point when it runs alone.
  const running = startTestRuntime(conformanceApp, { tenants: ['acme'], operators: true, adapter });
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
    return { appNs: runtime.namespace.id, controlNs: runtime.control.namespace.id, enqueue, ok };
  }

  test('without a ready work process the revision is not judged: a serving process does not count', async () => {
    const { appNs, enqueue, ok } = await setup();
    const id = await enqueue('app', {
      queue: 'answers-rev',
      build: { id: 'ahead', revision: 2_000_000_000 },
    });
    expect(await ok('core.jobExplanation', { id, namespace: appNs })).toMatchObject({
      state: 'available',
      waitingFor: 'slot',
    });
  });

  test('core.jobLanes merges the namespaces busiest first: a busier control lane leads, also under a limit', async () => {
    const { appNs, controlNs, enqueue, ok } = await setup();
    const queue = 'answers-merge';
    for (let n = 0; n < 3; n += 1) await enqueue('control', { queue });
    await enqueue('app', { queue });
    const every = await ok('core.jobLanes', { queue });
    expect(every.items.map((item) => [item.namespace, item.due])).toEqual([
      [controlNs, 3],
      [appNs, 1],
    ]);
    const cut = await ok('core.jobLanes', { queue, limit: 1 });
    expect(cut.items.map((item) => item.namespace)).toEqual([controlNs]);
    expect(cut.truncated).toBe(true);
  });

  test('core.jobLanes of one namespace that holds more lanes than the limit says truncated', async () => {
    const { appNs, enqueue, ok } = await setup();
    const queue = 'answers-cut';
    await enqueue('app', { queue, priority: 'high' });
    await enqueue('app', { queue, priority: 'low' });
    const all = await ok('core.jobLanes', { queue, namespace: appNs });
    expect(all.items).toHaveLength(2);
    expect(all.truncated).toBe(false);
    const cut = await ok('core.jobLanes', { queue, namespace: appNs, limit: 1 });
    expect(cut.items).toHaveLength(1);
    expect(cut.truncated).toBe(true);
  });

  test('core.jobLanes and core.jobList with a namespace answer that namespace only', async () => {
    const { appNs, controlNs, enqueue, ok } = await setup();
    const queue = 'answers-ns';
    await enqueue('app', { queue });
    await enqueue('control', { queue });
    for (const namespace of [appNs, controlNs]) {
      const lanes = await ok('core.jobLanes', { queue, namespace });
      expect(lanes.items.map((item) => item.namespace)).toEqual([namespace]);
      const listed = await ok('core.jobList', { queue, namespace, state: 'available' });
      expect(listed.items.map((item) => item.namespace)).toEqual([namespace]);
    }
  });

  test('core.jobStats, core.jobLanes and core.jobList with a queue answer that queue only', async () => {
    const { enqueue, ok } = await setup();
    const queue = 'answers-queue';
    await enqueue('app', { queue });
    await enqueue('app', { queue: 'answers-other' });
    const queuesOf = (answer: Items) => new Set(answer.items.map((item) => item.queue));
    expect(queuesOf(await ok('core.jobStats', { queue }))).toEqual(new Set([queue]));
    expect(queuesOf(await ok('core.jobLanes', { queue }))).toEqual(new Set([queue]));
    expect(queuesOf(await ok('core.jobList', { queue, state: 'available' }))).toEqual(
      new Set([queue]),
    );
  });
});
