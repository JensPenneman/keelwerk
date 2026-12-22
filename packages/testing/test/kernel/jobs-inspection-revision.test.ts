import type { Carrier, StorageRow } from '@keelwerk/core';
import { presumedGoneAfterMs } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { acmeScope, jobOf } from './support/worker-kit.ts';

const operator: Carrier = { transport: 'test', local: { inProcess: true } };
const queue = 'revq';
/** A revision above the test build's, so no worker of the runtime takes a job enqueued at it. */
const ahead = 2_000_000_000;

describe.each(['memory', 'pglite'] as const)(
  'the revision core.jobExplanation judges on %s',
  (adapter) => {
    const running = startTestRuntime(conformanceApp, {
      tenants: ['acme'],
      operators: true,
      adapter,
      workers: { queues: [queue] },
    });
    afterAll(async () => (await running).stop());

    async function setup() {
      const runtime = await running;
      const control = runtime.control;
      const deployment = { level: 'deployment' } as const;
      const processes = runtime.app.registry.entities.get('core.process')?.descriptor;
      if (processes === undefined) throw new Error('the app does not register core.process');
      const enqueueAhead = (): Promise<string> =>
        runtime.adapter.unit(runtime.namespace, acmeScope(runtime) as never, (unit) =>
          unit.jobs.enqueue(jobOf(runtime, { queue, build: { id: 'ahead', revision: ahead } })),
        );
      const explain = async (id: string): Promise<Record<string, unknown>> => {
        const outcome = await runtime.invoker.invoke<unknown, Record<string, unknown>>({
          action: 'core.jobExplanation',
          input: { id, namespace: runtime.namespace.id },
          carrier: operator,
          requestId: crypto.randomUUID(),
          signal: new AbortController().signal,
        });
        if (!outcome.ok) throw outcome.error;
        return outcome.value;
      };
      /** Writes a `core.process` row of a work process of revision `ahead + 1`, as another process would. */
      const plant = async (over: Pick<StorageRow, 'state' | 'heartbeatAt'>): Promise<string> => {
        const at = runtime.clock.now();
        const id = crypto.randomUUID();
        const row: StorageRow = {
          id,
          node: 'elsewhere',
          roles: ['work'],
          buildId: 'ahead',
          revision: ahead + 1,
          ...over,
          createdAt: at,
          updatedAt: at,
          version: 1,
        };
        await control.adapter.unit(control.namespace, deployment, (unit) =>
          unit.rows.insert(processes, [row]),
        );
        return id;
      };
      const unplant = (ids: readonly string[]) =>
        control.adapter.unit(control.namespace, deployment, (unit) =>
          unit.rows.purge(processes, ids),
        );
      return { runtime, enqueueAhead, explain, plant, unplant };
    }

    test('a job above the revision of every live work process explains as revision', async () => {
      const { enqueueAhead, explain } = await setup();
      const explained = await explain(await enqueueAhead());
      expect(explained).toMatchObject({ state: 'available', waitingFor: 'revision' });
      expect(String(explained.detail)).toContain(`enqueued at revision ${ahead};`);
    });

    test('a ready work process silent for 30 seconds or a stopped one does not count', async () => {
      const { runtime, enqueueAhead, explain, plant, unplant } = await setup();
      const id = await enqueueAhead();
      const planted: string[] = [];
      try {
        const silentSince = runtime.clock.now().subtract({ milliseconds: presumedGoneAfterMs });
        planted.push(await plant({ state: 'ready', heartbeatAt: silentSince }));
        const silent = await explain(id);
        expect(silent).toMatchObject({ state: 'available', waitingFor: 'revision' });
        expect(String(silent.detail)).not.toContain(String(ahead + 1));
        planted.push(await plant({ state: 'stopped', heartbeatAt: runtime.clock.now() }));
        const stopped = await explain(id);
        expect(stopped).toMatchObject({ state: 'available', waitingFor: 'revision' });
        expect(String(stopped.detail)).not.toContain(String(ahead + 1));
      } finally {
        await unplant(planted);
      }
    });

    test('a ready work process of a higher revision that beat 20 seconds ago counts: the job waits for a slot', async () => {
      const { runtime, enqueueAhead, explain, plant, unplant } = await setup();
      const id = await enqueueAhead();
      const planted: string[] = [];
      try {
        const beat = runtime.clock.now().subtract({ seconds: 20 });
        planted.push(await plant({ state: 'ready', heartbeatAt: beat }));
        expect(await explain(id)).toMatchObject({ state: 'available', waitingFor: 'slot' });
      } finally {
        await unplant(planted);
      }
      expect(await explain(id)).toMatchObject({ state: 'available', waitingFor: 'revision' });
    });
  },
);
