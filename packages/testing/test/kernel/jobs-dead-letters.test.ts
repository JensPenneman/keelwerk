import type { Carrier, StoredJobSpec, WireError } from '@keelwerk/core';
import { afterAll, afterEach, describe, expect, test } from 'vitest';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testOperator } from '../../src/harness/test-operator.ts';
import { call, callWithId, local } from './support/core-actions-kit.ts';
import { acmeScope, askCloseAll, jobOf, startWatched, statsOf } from './support/worker-kit.ts';

/** The one taker the tests let through while they make a command job lose its leases. */
const loser = 'probe.losing';
const namespaceScope = { level: 'namespace', reason: 'test' } as const;
const deployment = { level: 'deployment' } as const;
const death: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};
/** The actor of a call over the in-process operator carrier. */
const caller = { kind: 'operator', id: 'local.in-process', via: 'core.operator' };

const { runtime, spy } = await startWatched({ workers: true });
afterAll(() => runtime.stop());

const tenant = acmeScope(runtime);
type Where = 'app' | 'control';
const targetOf = (where: Where) =>
  where === 'app'
    ? { adapter: runtime.adapter, namespace: runtime.namespace }
    : { adapter: runtime.control.adapter, namespace: runtime.control.namespace };
const namespaceOf = (where: Where) => targetOf(where).namespace.id;

/** A dead letter of `queue`, which no worker serves, after one attempt: in a tenant of the app namespace, or in the deployment scope of the control namespace. */
async function kill(queue: string, where: Where = 'app', over: Partial<StoredJobSpec> = {}) {
  const { adapter, namespace } = targetOf(where);
  const scope = where === 'app' ? tenant : deployment;
  const id = await adapter.unit(namespace, scope, (unit) =>
    unit.jobs.enqueue(jobOf(runtime, { queue, scope, ...over })),
  );
  await adapter.unit(namespace, namespaceScope, async (unit) => {
    const taken = await unit.jobs.take(queue, 'w1', {
      limit: 1,
      capabilitySets: [''],
      maxRevision: 100,
      leaseMs: 60_000,
    });
    const [mine] = taken.jobs;
    if (mine?.id !== id) throw new Error('the job was not taken');
    await unit.jobs.complete(mine.attempt, 'w1', { kind: 'dead', error: death });
  });
  return id;
}

/** What the namespace holds of `id`. */
async function recordOf(id: string, where: Where = 'app') {
  const { adapter, namespace } = targetOf(where);
  const [record] = await adapter.unit(
    namespace,
    namespaceScope,
    (unit) => unit.jobs.inspect({ id, limit: 1 }),
    { readOnly: true },
  );
  return record;
}

const replay = (input: Record<string, unknown>, carrier: Carrier = local) =>
  call(runtime.invoker, carrier, 'core.replayJob', input);
const discard = (input: Record<string, unknown>, carrier: Carrier = local) =>
  call(runtime.invoker, carrier, 'core.discardJob', input);
const inApp = (id: string) => ({ id, namespace: namespaceOf('app') });

const receiptOf = (commandId: string) =>
  runtime.adapter.unit(runtime.namespace, tenant, (unit) => unit.receipts.get(commandId));
/** The change records of the receipt of `commandId`, oldest first. */
async function changesOf(commandId: string) {
  const page = await runtime.adapter.unit(runtime.namespace, tenant, (unit) =>
    unit.events.readAll(null, { limit: 1000, includeTransient: true }),
  );
  return page.events.filter(
    (event) => event.stream.type === 'core.commandReceipt' && event.commandId === commandId,
  );
}
const commandJobOf = (commandId: string) =>
  spy.takes
    .flatMap((take) => take.jobs)
    .find((job) => 'action' in job.run && job.run.commandId === commandId)?.id;
const step = (milliseconds: number) => runtime.advanceTo(runtime.clock.now().add({ milliseconds }));

/** A `loans.closeAll` command job ended dead by three lost leases, its receipt accepted; answers its id. */
async function deadCommandJob(commandId: string): Promise<string> {
  spy.refuseTake = (_queue, worker) => worker !== loser;
  expect((await askCloseAll(runtime, commandId)).ok).toBe(true);
  for (let loss = 0; loss < 3; loss += 1) {
    await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) =>
      unit.jobs.take('commands', loser, {
        limit: 1,
        capabilitySets: [''],
        maxRevision: 1000,
        leaseMs: 1,
      }),
    );
    await step(10);
  }
  spy.refuseTake = undefined;
  await step(100_000);
  const id = commandJobOf(commandId);
  if (id === undefined) throw new Error('the command job was not taken');
  expect((await recordOf(id))?.kept?.state).toBe('dead');
  return id;
}

// A case that held the takes back frees them, and what it left takeable runs before the next case.
afterEach(async () => {
  spy.refuseTake = undefined;
  await step(1000);
});

describe('core.replayJob and core.discardJob (9.5.4)', () => {
  test('replay makes a dead letter available with attempt 0', async () => {
    const id = await kill('q-replay');
    expect((await recordOf(id))?.kept).toMatchObject({ state: 'dead', attempt: 1 });
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: true } });
    expect((await recordOf(id))?.kept).toMatchObject({ state: 'available', attempt: 0 });
  });

  test('discard removes it and the stats count it dead before and not after', async () => {
    const id = await kill('q-discard');
    expect((await statsOf(runtime, 'q-discard'))?.dead).toBe(1);
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    expect((await recordOf(id))?.kept).toBeNull();
    expect((await statsOf(runtime, 'q-discard'))?.dead ?? 0).toBe(0);
  });

  test('a second discard answers false', async () => {
    const id = await kill('q-twice');
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: false } });
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: false } });
  });

  test("discard fails the job's own accepted receipt with core.job_discarded and appends its change record", async () => {
    const commandId = '00000000-0000-7000-8000-000000000071';
    const id = await deadCommandJob(commandId);
    expect((await receiptOf(commandId))?.status).toBe('accepted');
    const before = (await changesOf(commandId)).length;
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    const failure = { ok: false, error: { kind: 'unavailable', code: 'core.job_discarded' } };
    expect(await receiptOf(commandId)).toMatchObject({ status: 'failed', outcome: failure });
    const changes = await changesOf(commandId);
    expect(changes).toHaveLength(before + 1);
    expect(changes.at(-1)).toMatchObject({
      type: 'core.commandReceipt.changed',
      actor: caller,
      data: { set: { status: 'failed', outcome: failure } },
    });
  });

  test('a discard of a command job that is not dead answers false and leaves its receipt accepted', async () => {
    const commandId = '00000000-0000-7000-8000-000000000072';
    const id = await deadCommandJob(commandId);
    spy.refuseTake = () => true;
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: true } });
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: false } });
    expect((await receiptOf(commandId))?.status).toBe('accepted');
  });

  test('a dead job without a receipt is discarded without error', async () => {
    const commandId = '00000000-0000-7000-8000-000000000073';
    const id = await kill('q-unreceipted', 'app', {
      run: { action: 'loans.closeAll', input: {}, commandId },
      causation: { commandId },
    });
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    expect(await receiptOf(commandId)).toBeUndefined();
  });

  test('an id two namespaces hold is refused as validation and works with its namespace', async () => {
    // The lower counter is raised until both namespaces hold a dead letter under one id.
    let app = await kill('q-shared');
    let control = await kill('q-shared', 'control');
    for (let round = 0; round < 200 && app !== control; round += 1) {
      if (Number(app) < Number(control)) app = await kill('q-shared');
      else control = await kill('q-shared', 'control');
    }
    expect(app).toBe(control);
    for (const refused of [await replay({ id: app }), await discard({ id: app })]) {
      expect(refused).toMatchObject({ ok: false, error: { kind: 'validation' } });
      const message = refused.ok ? '' : refused.error.message;
      expect(message).toContain(namespaceOf('app'));
      expect(message).toContain(namespaceOf('control'));
    }
    expect(await replay(inApp(app))).toMatchObject({ ok: true, value: { replayed: true } });
    expect((await recordOf(app))?.kept?.state).toBe('available');
    expect((await recordOf(app, 'control'))?.kept?.state).toBe('dead');
  });

  test('an unknown namespace is not_found', async () => {
    for (const ask of [replay, discard]) {
      expect(await ask({ id: '1', namespace: 'ns-nobody' })).toMatchObject({
        ok: false,
        error: { kind: 'not_found' },
      });
    }
  });

  test('a user and a tenant operator are forbidden', async () => {
    const id = await kill('q-refused');
    const user = testCarrier(runtime.tenants.acme, { subject: 'bea', roles: [], claims: {} });
    const tenantOperator = testCarrier(runtime.tenants.acme, testOperator('olive'));
    for (const carrier of [user, tenantOperator]) {
      for (const ask of [replay, discard]) {
        expect(await ask(inApp(id), carrier)).toMatchObject({
          ok: false,
          error: { kind: 'forbidden', code: 'core.forbidden' },
        });
      }
    }
    expect((await recordOf(id))?.kept?.state).toBe('dead');
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: true } });
  });

  test('a dead letter of the deployment scope in the control namespace is discarded', async () => {
    const id = await kill('q-control', 'control');
    expect((await recordOf(id, 'control'))?.kept?.scope).toEqual(deployment);
    expect(await discard({ id, namespace: namespaceOf('control') })).toMatchObject({
      ok: true,
      value: { discarded: true },
    });
    expect((await recordOf(id, 'control'))?.kept).toBeNull();
  });

  test('a dead command job keeps its receipt accepted and its replay runs it to success', async () => {
    const commandId = '00000000-0000-7000-8000-000000000074';
    const id = await deadCommandJob(commandId);
    expect((await receiptOf(commandId))?.status).toBe('accepted');
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: true } });
    await runtime.drainJobs();
    expect((await receiptOf(commandId))?.status).toBe('completed');
    expect((await recordOf(id))?.finished?.outcome).toBe('succeeded');
  });

  afterEach(() => {
    spy.afterReceiptComplete = undefined;
  });

  test('a discard whose receipt write fails is rolled back with it: the job stays dead and its receipt accepted', async () => {
    const commandId = '00000000-0000-7000-8000-000000000081';
    const id = await deadCommandJob(commandId);
    spy.afterReceiptComplete = () => {
      throw new Error('the unit went down');
    };
    const refused = await discard(inApp(id));
    spy.afterReceiptComplete = undefined;
    expect(refused).toMatchObject({ ok: false });
    expect((await recordOf(id))?.kept?.state).toBe('dead');
    expect((await receiptOf(commandId))?.status).toBe('accepted');
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    expect((await receiptOf(commandId))?.status).toBe('failed');
  });

  test.each([
    ['discard', 'core.discardJob', 'discarded', '00000000-0000-7000-8000-000000000082'],
    ['replay', 'core.replayJob', 'replayed', '00000000-0000-7000-8000-000000000083'],
  ] as const)(
    'a repeat of a %s with the same command id answers the recorded answer',
    async (_, action, answer, commandId) => {
      const id = await kill(`q-again-${answer}`);
      for (let repeat = 0; repeat < 2; repeat += 1) {
        expect(await callWithId(runtime.invoker, action, inApp(id), commandId)).toMatchObject({
          ok: true,
          value: { [answer]: true },
        });
      }
      const fresh = action === 'core.discardJob' ? discard : replay;
      expect(await fresh(inApp(id))).toMatchObject({ ok: true, value: { [answer]: false } });
    },
  );

  test('a discard moves the expiry of the receipt it fails to a day after the discard', async () => {
    const commandId = '00000000-0000-7000-8000-000000000084';
    const id = await deadCommandJob(commandId);
    const accepted = await receiptOf(commandId);
    await step(3_600_000);
    const expected = runtime.clock.now().add({ hours: 24 });
    expect(accepted?.expiresAt.epochMilliseconds).toBeLessThan(expected.epochMilliseconds);
    expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
    const failed = await receiptOf(commandId);
    expect(failed?.status).toBe('failed');
    expect(failed?.expiresAt.toString()).toBe(expected.toString());
  });

  test.each([
    ['the namespace holds no job of that id', async (): Promise<string> => '9223372036854775806'],
    [
      'the job has only its history row',
      async () => {
        const id = await kill('q-replay-gone');
        expect(await discard(inApp(id))).toMatchObject({ ok: true, value: { discarded: true } });
        return id;
      },
    ],
    [
      'the job is not dead',
      async () => {
        const id = await kill('q-replay-live');
        expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: true } });
        await step(1000);
        return id;
      },
    ],
  ] as const)('a replay answers false and changes nothing when %s', async (_, made) => {
    const id = await made();
    const before = await recordOf(id);
    expect(await replay(inApp(id))).toMatchObject({ ok: true, value: { replayed: false } });
    expect(await recordOf(id)).toEqual(before);
  });
});
