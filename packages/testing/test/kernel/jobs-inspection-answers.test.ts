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
    const app = { adapter: runtime.adapter, namespace: runtime.namespace };
    const spec = (over: Partial<StoredJobSpec> & { readonly queue: string }) =>
      jobOf(runtime, over);
    const enqueue = (job: StoredJobSpec): Promise<string> =>
      app.adapter.unit(app.namespace, acmeScope(runtime) as never, (unit) =>
        unit.jobs.enqueue(job),
      );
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
    return { appNs: runtime.namespace.id, spec, enqueue, ok };
  }

  test('without a ready work process the revision is not judged: a serving process does not count', async () => {
    const { appNs, spec, enqueue, ok } = await setup();
    const id = await enqueue(
      spec({ queue: 'answers-rev', build: { id: 'ahead', revision: 2_000_000_000 } }),
    );
    expect(await ok('core.jobExplanation', { id, namespace: appNs })).toMatchObject({
      state: 'available',
      waitingFor: 'slot',
    });
  });
});
