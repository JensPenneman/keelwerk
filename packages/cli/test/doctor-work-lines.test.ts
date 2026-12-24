import { startTestRuntime } from '@keelwerk/testing';
import { libraryApp } from '@keelwerk/testing/fixtures';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { controlReaderOf } from '../src/doctor/control-reader-of.ts';
import { controlSourceOf } from '../src/doctor/control-source-of.ts';
import { deploymentCheckList } from '../src/doctor/deployment-check-list.ts';
import { known } from '../src/doctor/known.ts';
import { namespaceSourceOf } from '../src/doctor/namespace-source-of.ts';
import { readDeploymentFacts } from '../src/doctor/read-deployment-facts.ts';
import { runDeploymentChecks } from '../src/doctor/run-deployment-checks.ts';
import { workReaderOf } from '../src/doctor/work-reader-of.ts';
import { definitionOf } from './support/deployment-definition-of.ts';
import { input } from './support/deployment-input-of.ts';
import { createFakeHost } from './support/fake-host.ts';

const groups = ['dead-letters', 'parked-streams', 'consumer-leases', 'paused-queues'];

describe('the four work lines of doctor over a store prepared with their conditions', () => {
  let runtime: Awaited<ReturnType<typeof startTestRuntime<typeof libraryApp, 'acme'>>>;

  beforeAll(async () => {
    runtime = await startTestRuntime(libraryApp, { adapter: 'pglite', tenants: ['acme'] });
    const control = runtime.control;
    await control.adapter.unit(control.namespace, { level: 'deployment' }, async (unit) =>
      unit.pauses?.pause({
        namespaceId: null,
        queue: 'mail',
        scopeId: null,
        pausedBy: { kind: 'operator', id: 'ada', via: 'test' },
        reason: 'the provider is down',
        pausedAt: runtime.clock.now(),
      }),
    );
    const scope = {
      level: 'tenant',
      backendId: runtime.backendId,
      tenantId: runtime.tenants.acme.id,
    } as const;
    await runtime.sealed.unit(runtime.namespace, scope, (unit) =>
      unit.consumers.park(
        'test.park',
        { type: 'library.book', id: '00000000-0000-7000-8000-000000000a01' },
        5n,
        {
          kind: 'internal',
          code: 'core.internal',
          message: 'down',
          retryable: false,
          requestId: 'r',
        },
      ),
    );
    const namespaceScope = { level: 'namespace', reason: 'test' } as const;
    await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) =>
      unit.consumers.acquireLease('test.gone', 'owner-1', 1000),
    );
    const id = await runtime.adapter.unit(runtime.namespace, scope, (unit) =>
      unit.jobs.enqueue({
        queue: 'inspected',
        kind: 'action',
        run: { action: 'core.me', input: {} },
        scope,
        principal: { resolver: 'core.runtime', principalId: 'core.runtime' },
        causation: {},
        build: { id: 'test-build', revision: 1 },
        laneCap: 4,
        createdAt: runtime.clock.now(),
      }),
    );
    await runtime.adapter.unit(runtime.namespace, namespaceScope, async (unit) => {
      const taken = await unit.jobs.take('inspected', 'w1', {
        limit: 10,
        capabilitySets: [''],
        maxRevision: 100,
        leaseMs: 60_000,
      });
      const mine = taken.jobs.find((entry) => entry.id === id);
      if (mine === undefined) throw new Error('the job was not taken');
      await unit.jobs.complete(mine.attempt, 'w1', {
        kind: 'dead',
        error: {
          kind: 'unavailable',
          code: 'core.unavailable',
          message: 'down',
          retryable: true,
          requestId: 'r',
        },
      });
    });
    await runtime.advanceTo(runtime.clock.now().add({ seconds: 60 }));
  });

  afterAll(async () => {
    await runtime.stop();
  });

  test('each of the four lines appears for its prepared condition and nothing else is judged in their groups', async () => {
    const { schedule } = createFakeHost().host;
    const registry = runtime.app.registry;
    const now = () => runtime.clock.now();
    const facts = await readDeploymentFacts(
      input(definitionOf(), {
        reader: known(
          controlReaderOf(
            controlSourceOf(runtime.control.adapter, runtime.control.namespace, registry, schedule),
            now,
          ),
        ),
        work: known(
          workReaderOf(
            [
              {
                label: 'control',
                source: namespaceSourceOf(
                  runtime.control.adapter,
                  runtime.control.namespace,
                  schedule,
                ),
              },
              {
                label: 'main/library',
                source: namespaceSourceOf(runtime.adapter, runtime.namespace, schedule),
              },
            ],
            now,
          ),
        ),
      }),
    );
    const found = runDeploymentChecks(deploymentCheckList, facts).filter((entry) =>
      groups.includes(entry.check),
    );
    expect(found.map((entry) => [entry.check, entry.severity, entry.subject])).toEqual([
      ['dead-letters', 'warning', 'main/library inspected'],
      ['parked-streams', 'warning', 'main/library test.park'],
      ['consumer-leases', 'note', 'main/library test.gone'],
      ['paused-queues', 'note', 'mail'],
    ]);
    expect(found.map((entry) => entry.message)).toEqual([
      expect.stringContaining('1 dead job in the queue inspected'),
      expect.stringContaining('1 stream parked for the consumer test.park'),
      expect.stringContaining('the lease of the consumer test.gone'),
      expect.stringContaining('the queue mail is paused in every namespace'),
    ]);
  });
});
