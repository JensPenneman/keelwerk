import type { Carrier, StoredJobSpec, WireError } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { acmeScope, jobOf } from './support/worker-kit.ts';

const operator: Carrier = { transport: 'test', local: { inProcess: true } };
const namespaceScope = { level: 'namespace', reason: 'test' } as const;
const unavailable: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};

type Items = { readonly items: readonly Record<string, unknown>[]; readonly truncated?: boolean };

describe.each(['memory', 'pglite'] as const)('job inspection on %s', (adapter) => {
  const running = startTestRuntime(conformanceApp, { tenants: ['acme'], operators: true, adapter });
  afterAll(async () => (await running).stop());

  async function setup() {
    const runtime = await running;
    const app = { adapter: runtime.adapter, namespace: runtime.namespace };
    const control = { adapter: runtime.control.adapter, namespace: runtime.control.namespace };
    const tenant = acmeScope(runtime) as StoredJobSpec['scope'];
    const deployment = { level: 'deployment' } as const;
    const spec = (over: Partial<StoredJobSpec> & { readonly queue: string }, where = 'app') =>
      jobOf(runtime, {
        ...(where === 'app' ? {} : { scope: deployment }),
        ...over,
      });
    const enqueue = (where: 'app' | 'control', job: StoredJobSpec): Promise<string> => {
      const target = where === 'app' ? app : control;
      return target.adapter.unit(
        target.namespace,
        where === 'app' ? (tenant as never) : deployment,
        (unit) => unit.jobs.enqueue(job),
      );
    };
    const kill = async (where: 'app' | 'control', job: StoredJobSpec): Promise<string> => {
      const id = await enqueue(where, job);
      const target = where === 'app' ? app : control;
      await target.adapter.unit(target.namespace, namespaceScope, async (unit) => {
        const taken = await unit.jobs.take(job.queue, 'w1', {
          limit: 100,
          capabilitySets: [''],
          maxRevision: 100,
          leaseMs: 60_000,
        });
        const mine = taken.jobs.find((entry) => entry.id === id);
        if (mine === undefined) throw new Error('the job was not taken');
        await unit.jobs.complete(mine.attempt, 'w1', { kind: 'dead', error: unavailable });
      });
      return id;
    };
    const idsOf = async (where: 'app' | 'control'): Promise<readonly number[]> => {
      const target = where === 'app' ? app : control;
      const records = await target.adapter.unit(
        target.namespace,
        namespaceScope,
        (unit) => unit.jobs.inspect({ limit: 10_000 }),
        { readOnly: true },
      );
      return records.map((record) => Number(record.id));
    };
    const ask = (action: string, input: unknown = {}, carrier: Carrier = operator) =>
      runtime.invoker.invoke<unknown, Record<string, unknown>>({
        action,
        input,
        carrier,
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
      });
    const ok = async <T = Items>(action: string, input: unknown = {}): Promise<T> => {
      const outcome = await ask(action, input);
      if (!outcome.ok) throw outcome.error;
      return outcome.value as T;
    };
    /** A job id both namespaces hold: the lower counter is raised by enqueueing there until it catches up. */
    const sharedId = async (): Promise<string> => {
      for (let round = 0; round < 200; round += 1) {
        const mine = Math.max(0, ...(await idsOf('app')));
        const theirs = Math.max(0, ...(await idsOf('control')));
        if (mine === theirs && mine > 0) return String(mine);
        if (mine < theirs) await enqueue('app', spec({ queue: 'commands', runAt: later() }));
        else await enqueue('control', spec({ queue: 'commands', runAt: later() }, 'control'));
      }
      throw new Error('no shared id');
    };
    const later = () => runtime.clock.now().add({ hours: 6 });
    return { runtime, app, control, spec, enqueue, kill, idsOf, ask, ok, sharedId, later };
  }

  test('core.jobList lists dead letters by default, with id and namespace as two members', async () => {
    const { runtime, spec, kill, ok, enqueue } = await setup();
    const id = await kill(
      'app',
      spec({ queue: 'commands', run: { action: 'a.b', input: { secret: 'x' } } }),
    );
    await enqueue('app', spec({ queue: 'commands' }));
    const listed = await ok('core.jobList');
    const mine = listed.items.find(
      (item) => item.id === id && item.namespace === runtime.namespace.id,
    );
    expect(mine).toMatchObject({ state: 'dead', queue: 'commands', runs: 'a.b' });
    expect(listed.items.every((item) => item.state === 'dead')).toBe(true);
    expect(listed.truncated).toBe(false);
    expect(JSON.stringify(listed)).not.toContain('secret');
    expect(JSON.stringify(listed)).not.toContain('"input"');
  });

  test('core.jobList cuts at the limit and says so', async () => {
    const { spec, kill, ok } = await setup();
    await kill('app', spec({ queue: 'limitq' }));
    await kill('app', spec({ queue: 'limitq' }));
    const cut = await ok('core.jobList', { queue: 'limitq', limit: 1 });
    expect(cut.items).toHaveLength(1);
    expect(cut.truncated).toBe(true);
    const whole = await ok('core.jobList', { queue: 'limitq', limit: 2 });
    expect(whole.items).toHaveLength(2);
    expect(whole.truncated).toBe(false);
  });

  test('core.jobExplanation of a cancelled job is gone and carries the cancelled outcome', async () => {
    const { runtime, app, spec, enqueue, ok } = await setup();
    const key = { value: 'cancel-me', onConflict: 'replace' as const };
    const id = await enqueue(
      'app',
      spec({ queue: 'cancelq', runAt: runtime.clock.now().add({ hours: 6 }), key }),
    );
    await app.adapter.unit(app.namespace, namespaceScope, (unit) =>
      unit.jobs.cancel('cancelq', key.value),
    );
    expect(await ok('core.jobExplanation', { id, namespace: runtime.namespace.id })).toMatchObject({
      state: 'gone',
      outcome: 'cancelled',
      job: null,
    });
  });

  test("core.jobList with a state shows a timer's module and key and a commands key with a colon raw", async () => {
    const { spec, enqueue, ok, later } = await setup();
    const keyed = (value: string) => ({ value, onConflict: 'replace' as const });
    await enqueue(
      'app',
      spec({
        queue: 'timers',
        runAt: later(),
        key: keyed('billing:invoice-42'),
        principal: { resolver: 'core.runtime', principalId: 'billing.system' },
      }),
    );
    await enqueue(
      'app',
      spec({
        queue: 'timers',
        runAt: later(),
        key: keyed('invoice:43'),
        principal: { resolver: 'core.runtime', principalId: 'someone.else' },
      }),
    );
    await enqueue(
      'app',
      spec({
        queue: 'commands',
        runAt: later(),
        key: keyed('billing:invoice-44'),
        principal: { resolver: 'core.runtime', principalId: 'billing.system' },
      }),
    );
    const listed = await ok('core.jobList', { state: 'scheduled', limit: 1000 });
    const timers = listed.items.filter((item) => item.queue === 'timers');
    expect(timers.find((item) => item.module === 'billing')).toMatchObject({ key: 'invoice-42' });
    expect(timers.find((item) => item.key === 'invoice:43')).toMatchObject({ module: null });
    expect(listed.items.find((item) => item.queue === 'commands')).toMatchObject({
      module: null,
      key: 'billing:invoice-44',
    });
  });

  test("core.jobStats answers per namespace and counts dead letters; backendId keeps the backend's and its tenants' scopes", async () => {
    const { runtime, spec, kill, ok } = await setup();
    await kill('app', spec({ queue: 'statq' }));
    await kill('control', spec({ queue: 'statq' }, 'control'));
    const all = await ok('core.jobStats', { queue: 'statq' });
    const deadIn = (items: Items['items'], namespace: string) =>
      items
        .filter((item) => item.namespace === namespace)
        .reduce((sum, item) => sum + Number(item.dead), 0);
    expect(deadIn(all.items, runtime.namespace.id)).toBe(1);
    expect(deadIn(all.items, runtime.control.namespace.id)).toBe(1);
    const backend = await ok('core.jobStats', { queue: 'statq', backendId: runtime.backendId });
    expect(deadIn(backend.items, runtime.namespace.id)).toBe(1);
    expect(deadIn(backend.items, runtime.control.namespace.id)).toBe(0);
    const one = await ok('core.jobStats', {
      queue: 'statq',
      namespace: runtime.control.namespace.id,
    });
    expect(new Set(one.items.map((item) => item.namespace))).toEqual(
      new Set([runtime.control.namespace.id]),
    );
  });

  test('core.jobLanes answers the busiest lanes with their namespace and cuts at the limit', async () => {
    const { runtime, spec, enqueue, ok } = await setup();
    for (let n = 0; n < 3; n += 1) await enqueue('app', spec({ queue: 'laneq' }));
    await enqueue('control', spec({ queue: 'laneq' }, 'control'));
    const cut = await ok('core.jobLanes', { queue: 'laneq', limit: 1 });
    expect(cut.items).toHaveLength(1);
    expect(cut.truncated).toBe(true);
    expect(cut.items[0]).toMatchObject({ namespace: runtime.namespace.id, queue: 'laneq', due: 3 });
    const every = await ok('core.jobLanes', { queue: 'laneq' });
    expect(every.items.map((item) => [item.namespace, item.due])).toEqual([
      [runtime.namespace.id, 3],
      [runtime.control.namespace.id, 1],
    ]);
    expect(every.truncated).toBe(false);
  });

  test('core.jobExplanation resolves an id that one namespace holds', async () => {
    const { runtime, spec, enqueue, idsOf, ok } = await setup();
    const top = Math.max(0, ...(await idsOf('control')));
    let id = '0';
    while (Number(id) <= top) id = await enqueue('app', spec({ queue: 'commands' }));
    const explained = await ok<Record<string, unknown>>('core.jobExplanation', { id });
    expect(explained).toMatchObject({
      id,
      namespace: runtime.namespace.id,
      state: 'available',
      waitingFor: 'slot',
      outcome: null,
      job: { id, queue: 'commands', state: 'available' },
    });
    expect(String(explained.detail)).toContain('free worker slot');
    expect(JSON.stringify(explained)).not.toContain('"input"');
  });

  test('core.jobExplanation names a pause of the job queue', async () => {
    const { runtime, spec, enqueue, ok } = await setup();
    const queue = 'pausedq';
    const id = await enqueue('app', spec({ queue }));
    await ok('core.pauseQueue', { queue, namespace: runtime.namespace.id, reason: 'maintenance' });
    expect(await ok('core.jobExplanation', { id, namespace: runtime.namespace.id })).toMatchObject({
      state: 'available',
      waitingFor: 'paused',
    });
  });

  test('an id two namespaces hold is refused as validation naming both; with namespace it is explained', async () => {
    const { runtime, sharedId, ask, ok } = await setup();
    const id = await sharedId();
    const refused = await ask('core.jobExplanation', { id });
    expect(refused).toMatchObject({ ok: false, error: { kind: 'validation' } });
    const message = refused.ok ? '' : refused.error.message;
    expect(message).toContain(runtime.namespace.id);
    expect(message).toContain(runtime.control.namespace.id);
    for (const namespace of [runtime.namespace.id, runtime.control.namespace.id]) {
      expect(await ok('core.jobExplanation', { id, namespace })).toMatchObject({ id, namespace });
    }
  });

  test('an unknown namespace is not_found', async () => {
    const { ask } = await setup();
    expect(await ask('core.jobExplanation', { id: '1', namespace: 'nowhere' })).toMatchObject({
      ok: false,
      error: { kind: 'not_found' },
    });
    for (const action of ['core.jobList', 'core.jobLanes', 'core.jobStats']) {
      expect(await ask(action, { namespace: 'nowhere' }), action).toMatchObject({
        ok: false,
        error: { kind: 'not_found' },
      });
    }
  });

  test('the job queries are refused to a signed-in user', async () => {
    const { runtime, ask } = await setup();
    const user = testCarrier(runtime.tenants.acme, { subject: 'ada', roles: [], claims: {} });
    for (const [action, input] of [
      ['core.jobStats', {}],
      ['core.jobLanes', {}],
      ['core.jobList', {}],
      ['core.jobExplanation', { id: '1' }],
    ] as const) {
      expect(await ask(action, input, user), action).toMatchObject({
        ok: false,
        error: { kind: 'forbidden' },
      });
    }
  });
});
