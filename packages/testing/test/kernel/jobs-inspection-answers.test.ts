import type { Carrier, StoredJobSpec, WireError } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { acmeScope, jobOf } from './support/worker-kit.ts';

const operator: Carrier = { transport: 'test', local: { inProcess: true } };
const unavailable: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};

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
    /** Enqueues a job in the app namespace, takes it with `capabilitySets` and makes it a dead letter. */
    const kill = async (
      over: Partial<StoredJobSpec> & { readonly queue: string },
      capabilitySets: readonly string[],
    ): Promise<string> => {
      const id = await enqueue('app', over);
      const { adapter, namespace } = targets.app;
      await adapter.unit(namespace, { level: 'namespace', reason: 'test' }, async (unit) => {
        const taken = await unit.jobs.take(over.queue, 'w1', {
          limit: 100,
          capabilitySets,
          maxRevision: 100,
          leaseMs: 60_000,
        });
        const mine = taken.jobs.find((entry) => entry.id === id);
        if (mine === undefined) throw new Error('the job was not taken');
        await unit.jobs.complete(mine.attempt, 'w1', { kind: 'dead', error: unavailable });
      });
      return id;
    };
    const ask = (action: string, input: unknown) =>
      runtime.invoker.invoke<unknown, Record<string, unknown>>({
        action,
        input,
        carrier: operator,
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
      });
    const ok = async <T = Items>(action: string, input: unknown = {}): Promise<T> => {
      const outcome = await ask(action, input);
      if (!outcome.ok) throw outcome.error;
      return outcome.value as T;
    };
    return {
      appNs: runtime.namespace.id,
      appScope: targets.app.scope,
      controlNs: runtime.control.namespace.id,
      enqueue,
      kill,
      ask,
      ok,
    };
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

  test('a dead job lists and explains with its history error and its stored metadata', async () => {
    const { appNs, appScope, kill, ok } = await setup();
    const queue = 'answers-dead';
    const id = await kill(
      { queue, build: { id: 'test-build', revision: 7 }, capability: ['smtp-out'] },
      ['smtp-out'],
    );
    const listed = await ok('core.jobList', { queue });
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0]).toMatchObject({
      id,
      namespace: appNs,
      state: 'dead',
      kind: 'action',
      runs: 'loans.closeAll',
      effectId: null,
      revision: 7,
      capabilities: ['smtp-out'],
      priority: 'normal',
      group: null,
      deadLetter: null,
      lineage: null,
      scope: appScope,
      error: { kind: 'unavailable', code: 'core.unavailable', message: 'down' },
    });
    const explained = await ok<Record<string, unknown>>('core.jobExplanation', {
      id,
      namespace: appNs,
    });
    expect(explained).toMatchObject({
      state: 'dead',
      detail: 'dead: down',
      outcome: 'dead',
      error: { kind: 'unavailable', code: 'core.unavailable', message: 'down' },
      job: { id, state: 'dead', revision: 7, error: { message: 'down' } },
    });
  });

  test('an id above 9223372036854775807 is validation before its namespace is judged, known or not', async () => {
    const { appNs, ask } = await setup();
    for (const namespace of [undefined, appNs, 'nowhere']) {
      const input = {
        id: '9223372036854775808',
        ...(namespace === undefined ? {} : { namespace }),
      };
      expect(await ask('core.jobExplanation', input), String(namespace)).toMatchObject({
        ok: false,
        error: { kind: 'validation' },
      });
    }
  });

  test('lanes of equal counts in two namespaces: the lower lane id leads, whatever the namespace ids', async () => {
    const { appNs, controlNs, enqueue, ok } = await setup();
    const whereOf = (namespace: string) => (namespace === appNs ? 'app' : 'control');
    // `early` sorts first by namespace id; its lane is made with the higher lane id.
    const [early, late] = [appNs, controlNs].sort((a, b) => a.localeCompare(b));
    if (early === undefined || late === undefined) throw new Error('two namespaces expected');
    const laneIdOf = async (namespace: string, queue: string): Promise<number> => {
      const answer = await ok('core.jobLanes', { queue, namespace });
      return Number(answer.items[0]?.id);
    };
    const queue = 'answers-tie-id';
    await enqueue(whereOf(late), { queue });
    const lower = await laneIdOf(late, queue);
    // Each new queue makes a new lane: raise the lane ids of `early` past `lower`.
    for (let n = 0; ; n += 1) {
      if (n > 500) throw new Error('the lane ids did not rise');
      const filler = `answers-fill-${n}`;
      await enqueue(whereOf(early), { queue: filler });
      if ((await laneIdOf(early, filler)) >= lower) break;
    }
    await enqueue(whereOf(early), { queue });
    expect(await laneIdOf(early, queue)).toBeGreaterThan(lower);
    const merged = await ok('core.jobLanes', { queue });
    expect(merged.items.map((item) => item.namespace)).toEqual([late, early]);
  });
});
