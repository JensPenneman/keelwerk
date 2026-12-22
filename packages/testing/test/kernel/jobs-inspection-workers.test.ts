import { describe, expect, test } from 'vitest';
import { enqueueAll, jobSpecOf, ownQueue, startWatched } from './support/worker-kit.ts';

const namespaceScope = { level: 'namespace', reason: 'test' } as const;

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
});
