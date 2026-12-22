import type { EventWorker, QueuePause, RuntimeServiceContext } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { acmeScope, enqueueAll, jobSpecOf, ownQueue, startWatched } from './support/worker-kit.ts';

const namespaceScope = { level: 'namespace', reason: 'test' } as const;

function pauseOf(over: Partial<QueuePause> = {}): QueuePause {
  return {
    namespaceId: null,
    queue: 'smtpq',
    scopeId: null,
    pausedBy: { kind: 'user', id: 'op', via: 'test' },
    reason: 'maintenance',
    pausedAt: Temporal.Instant.from('2026-03-01T07:00:00Z'),
    ...over,
  };
}

describe('the kernel queue keeps one registration per work call', () => {
  test('draining one handle keeps the other worker of the same options object in the explanation', async () => {
    const { runtime } = await startWatched();
    try {
      const queue = ownQueue(runtime, { backendScopes: async () => [] });
      const shared = { slots: 1, capabilitySets: [''], revision: 1 };
      const first = await queue.work('smtpq', async () => undefined, shared);
      const second = await queue.work('smtpq', async () => undefined, shared);
      await enqueueAll(runtime, queue, [
        jobSpecOf(runtime, { queue: 'smtpq', capability: ['smtp-out'] }),
      ]);
      const [job] = await runtime.adapter.unit(
        runtime.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ queue: 'smtpq', limit: 10 }),
        { readOnly: true },
      );
      await first.drain(runtime.clock.now());
      expect(await queue.explain(job?.id ?? '')).toMatchObject({
        state: 'available',
        waitingFor: 'capability',
      });
      await second.drain(runtime.clock.now());
    } finally {
      await runtime.stop();
    }
  });
});

describe('the kernel queue inspects its own jobs', () => {
  test('the kernel queue explains with its own workers and gives stats per backend', async () => {
    const { runtime } = await startWatched();
    try {
      const tenantId = runtime.tenants.acme.id;
      const queue = ownQueue(runtime, {
        backendScopes: async (id) =>
          id === runtime.backendId ? [runtime.backendId, tenantId] : [],
      });
      const handle = await queue.work('smtpq', async () => undefined, {
        slots: 1,
        capabilitySets: [''],
        revision: 1,
      });
      await enqueueAll(runtime, queue, [
        jobSpecOf(runtime, { queue: 'smtpq', capability: ['smtp-out'] }),
      ]);
      const [first] = await runtime.adapter.unit(
        runtime.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ queue: 'smtpq', limit: 10 }),
        { readOnly: true },
      );
      expect(first).toBeDefined();
      const explanation = await queue.explain(first?.id ?? '');
      expect(explanation).toMatchObject({ state: 'available', waitingFor: 'capability' });
      const own = await queue.stats({ queue: 'smtpq', backendId: runtime.backendId });
      expect(own).toMatchObject([
        { queue: 'smtpq', capabilities: ['smtp-out'], queued: 1, dead: 0 },
      ]);
      expect(await queue.stats({ queue: 'smtpq', backendId: 'another-backend' })).toEqual([]);
      expect(await queue.stats({ queue: 'smtpq' })).toHaveLength(1);
      await handle.drain(runtime.clock.now());
      const afterDrain = await queue.explain(first?.id ?? '');
      expect(afterDrain).toMatchObject({ state: 'available' });
      expect(['slot', 'cap']).toContain(
        afterDrain.state === 'available' ? afterDrain.waitingFor : undefined,
      );
    } finally {
      await runtime.stop();
    }
  });

  test("the kernel queue explains with the pauses of the job's queue: whole, of its scope, of its namespace, of another namespace", async () => {
    const { runtime } = await startWatched();
    try {
      const tenantId = runtime.tenants.acme.id;
      let pauses: QueuePause[] = [pauseOf()];
      const queue = ownQueue(runtime, {
        pauses: { list: async (name) => pauses.filter((pause) => pause.queue === name) },
      });
      await enqueueAll(runtime, queue, [jobSpecOf(runtime, { queue: 'smtpq' })]);
      const [job] = await runtime.adapter.unit(
        runtime.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ queue: 'smtpq', limit: 10 }),
        { readOnly: true },
      );
      const explain = () => queue.explain(job?.id ?? '');
      expect(await explain()).toEqual({
        state: 'available',
        waitingFor: 'paused',
        detail: 'the queue "smtpq" is paused',
      });
      pauses = [pauseOf({ scopeId: tenantId })];
      expect(await explain()).toEqual({
        state: 'available',
        waitingFor: 'paused',
        detail: `the queue "smtpq" is paused for the scope ${tenantId}`,
      });
      pauses = [pauseOf({ namespaceId: runtime.namespace.id })];
      expect(await explain()).toEqual({
        state: 'available',
        waitingFor: 'paused',
        detail: 'the queue "smtpq" is paused',
      });
      pauses = [pauseOf({ namespaceId: 'another-namespace' })];
      expect(await explain()).toMatchObject({ state: 'available', waitingFor: 'slot' });
    } finally {
      await runtime.stop();
    }
  });

  test('the kernel queue judges only the workers of the job queue', async () => {
    const { runtime } = await startWatched();
    try {
      const queue = ownQueue(runtime, { pauses: { list: async () => [] } });
      const other = await queue.work('otherq', async () => undefined, {
        slots: 1,
        capabilitySets: [''],
        revision: 1,
      });
      await enqueueAll(runtime, queue, [
        jobSpecOf(runtime, { queue: 'smtpq', capability: ['smtp-out'] }),
      ]);
      const [job] = await runtime.adapter.unit(
        runtime.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ queue: 'smtpq', limit: 10 }),
        { readOnly: true },
      );
      expect(await queue.explain(job?.id ?? '')).toMatchObject({
        state: 'available',
        waitingFor: 'slot',
      });
      await other.drain(runtime.clock.now());
    } finally {
      await runtime.stop();
    }
  });

  test('a job above the revision of the queue workers explains as revision', async () => {
    const { runtime } = await startWatched();
    try {
      const queue = ownQueue(runtime, { pauses: { list: async () => [] } });
      const handle = await queue.work('smtpq', async () => undefined, {
        slots: 1,
        capabilitySets: [''],
        revision: 1,
      });
      await enqueueAll(runtime, queue, [
        jobSpecOf(runtime, { queue: 'smtpq', build: { id: 'test-build', revision: 5 } }),
      ]);
      const [job] = await runtime.adapter.unit(
        runtime.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ queue: 'smtpq', limit: 10 }),
        { readOnly: true },
      );
      expect(await queue.explain(job?.id ?? '')).toEqual({
        state: 'available',
        waitingFor: 'revision',
        detail: 'enqueued at revision 5; the workers run up to 1',
      });
      await handle.drain(runtime.clock.now());
    } finally {
      await runtime.stop();
    }
  });
});

describe("the runtime's kernel queue", () => {
  test('counts per backend over the control store: the backend and its tenants, not_found for an unknown backend', async () => {
    let given: RuntimeServiceContext | undefined;
    const spy: EventWorker = {
      id: 'test.contextSpy',
      roles: ['work'],
      kind: 'eventWorker',
      provides: [],
      runs: [],
      start: async (context) => {
        given = context;
      },
      stop: async () => undefined,
    };
    const { runtime } = await startWatched({ eventWorkers: [spy] });
    try {
      if (given === undefined) throw new Error('the services were not given their context');
      const { queue } = given;
      const spec = jobSpecOf(runtime, { queue: 'smtpq', capability: ['smtp-out'] });
      await runtime.adapter.unit(runtime.namespace, acmeScope(runtime), (unit) =>
        queue.enqueue(spec, unit),
      );
      expect(await queue.stats({ queue: 'smtpq', backendId: runtime.backendId })).toMatchObject([
        { queue: 'smtpq', capabilities: ['smtp-out'], queued: 1 },
      ]);
      await expect(
        queue.stats({ queue: 'smtpq', backendId: crypto.randomUUID() }),
      ).rejects.toMatchObject({ kind: 'not_found' });
    } finally {
      await runtime.stop();
    }
  });
});
