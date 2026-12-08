import { describe, expect, test } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
import { serializableInvokeApp } from './support/serializable-invoke-app.ts';

describe('a command that declares serializable and runs by an invoke (14.3.6)', () => {
  async function boot() {
    const runtime = await startTestRuntime(serializableInvokeApp, { tenants: ['acme'] });
    const asked: (string | undefined)[] = [];
    const target = runtime.adapter as { unit: typeof runtime.adapter.unit };
    const inner = target.unit.bind(runtime.adapter);
    target.unit = (namespace, scope, fn, options) => {
      asked.push(options?.isolation);
      return inner(namespace, scope, fn, options);
    };
    const tenant = runtime.tenants.acme;
    const call = async (action: string) => {
      asked.length = 0;
      const outcome = await runtime.invoker.invoke({
        action,
        input: {},
        carrier: testCarrier(tenant, testPrincipal('ada'), '203.0.113.7'),
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
        commandId: crypto.randomUUID(),
      });
      return { outcome, levels: asked.filter((level) => level !== undefined) };
    };
    const lines = async () =>
      (
        await runtime.adapter.unit(
          runtime.namespace,
          { level: 'tenant', backendId: runtime.backendId, tenantId: tenant.id },
          (unit) => unit.events.readAll(null, { limit: 100 }),
        )
      ).events.filter((event) => event.type === 'ledger.line.created').length;
    return { runtime, call, lines };
  }

  test('runs in the serializable unit of a caller that declares it', async () => {
    const { runtime, call, lines } = await boot();
    try {
      const done = await call('ledger.strictCaller');
      expect(done.outcome.ok).toBe(true);
      expect(done.levels).toEqual(['serializable']);
      expect(await lines()).toBe(1);
    } finally {
      await runtime.stop();
    }
  });

  test('runs in the serializable unit of a caller that declares it when a plain command sits between (depth 2)', async () => {
    const { runtime, call, lines } = await boot();
    try {
      const done = await call('ledger.deepCaller');
      expect(done.outcome.ok).toBe(true);
      expect(done.levels).toEqual(['serializable']);
      expect(await lines()).toBe(1);
    } finally {
      await runtime.stop();
    }
  });

  test('is refused with an internal error, and writes nothing, in the unit of a caller that does not', async () => {
    const { runtime, call, lines } = await boot();
    try {
      const refused = await call('ledger.plainCaller');
      expect(refused.outcome).toMatchObject({ ok: false, error: { kind: 'internal' } });
      expect(refused.levels).toEqual([]);
      expect(await lines()).toBe(0);
      const direct = await call('ledger.guarded');
      expect(direct.outcome.ok).toBe(true);
      expect(direct.levels).toEqual(['serializable']);
      expect(await lines()).toBe(1);
    } finally {
      await runtime.stop();
    }
  });
});
