import { afterAll, describe, expect, test } from 'vitest';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testOperator } from '../../src/harness/test-operator.ts';
import { call, callWithId, local } from './support/core-actions-kit.ts';
import {
  firstCommandId,
  pauseOn,
  pausesOf,
  resumeOn,
  secondCommandId,
} from './support/queue-pauses-kit.ts';
import { startWatched } from './support/worker-kit.ts';

const { runtime } = await startWatched();
afterAll(async () => {
  await runtime.stop();
});

describe('core.pauseQueue and core.resumeQueue (S-121)', () => {
  test('core.pauseQueue and core.resumeQueue answer over the operator carrier', async () => {
    const answered = await callWithId(
      runtime.invoker,
      'core.pauseQueue',
      { queue: 'q-doc', reason: 'x' },
      firstCommandId,
    );
    expect(answered).toMatchObject({
      ok: true,
      value: {
        namespace: null,
        queue: 'q-doc',
        scopeId: null,
        pausedBy: { kind: 'operator' },
        reason: 'x',
        pausedAt: runtime.clock.now().toString(),
      },
    });
    const replay = await callWithId(
      runtime.invoker,
      'core.pauseQueue',
      { queue: 'q-doc', reason: 'x' },
      firstCommandId,
    );
    expect(replay).toMatchObject({ ok: true, value: (answered as { value: unknown }).value });
    expect(await pausesOf(runtime, 'q-doc')).toHaveLength(1);
    expect(await resumeOn(runtime, 'q-doc')).toEqual({ resumed: true });
    expect(await resumeOn(runtime, 'q-doc')).toEqual({ resumed: false });
    expect(await pausesOf(runtime, 'q-doc')).toEqual([]);
    expect(
      await callWithId(runtime.invoker, 'core.resumeQueue', { queue: 'q-doc' }, secondCommandId),
    ).toMatchObject({
      ok: true,
      value: { resumed: false },
    });
  });

  test('a pause naming an unknown namespace is not_found and stores nothing', async () => {
    const outcome = await call(runtime.invoker, local, 'core.pauseQueue', {
      queue: 'q-unknown',
      namespace: 'ns-nobody',
      reason: 'x',
    });
    expect(outcome).toMatchObject({
      ok: false,
      error: { kind: 'not_found', code: 'core.not_found' },
    });
    expect(await pausesOf(runtime, 'q-unknown')).toEqual([]);
  });

  test('a pause of the control namespace and of an app namespace is stored', async () => {
    await pauseOn(runtime, 'q-named', { namespace: runtime.control.namespace.id });
    await pauseOn(runtime, 'q-named', { namespace: runtime.namespace.id });
    expect((await pausesOf(runtime, 'q-named')).map((row) => row.namespaceId)).toEqual(
      [runtime.control.namespace.id, runtime.namespace.id].toSorted(),
    );
  });

  test('a non-operator and a tenant operator are refused', async () => {
    const user = testCarrier(runtime.tenants.acme, { subject: 'bea', roles: [], claims: {} });
    const tenantOperator = testCarrier(runtime.tenants.acme, testOperator('olive'));
    for (const carrier of [user, tenantOperator]) {
      for (const action of ['core.pauseQueue', 'core.resumeQueue']) {
        expect(
          await call(runtime.invoker, carrier, action, { queue: 'q-refused', reason: 'x' }),
        ).toMatchObject({ ok: false, error: { kind: 'forbidden', code: 'core.forbidden' } });
      }
    }
    expect(await pausesOf(runtime, 'q-refused')).toEqual([]);
  });
});
