import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { startTestRuntime } from '@keelwerk/testing';
import { libraryApp } from '@keelwerk/testing/fixtures';
import { startPostgres } from '@keelwerk/testing/postgres';
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import type { DoctorFinding } from '../src/doctor/doctor-finding.ts';
import { removeTrees } from './layout-fixtures/materialise-tree.ts';
import { runDoctorCommand } from './support/run-doctor-command.ts';

const configOf = (ownerUrl: string) =>
  [
    "import { postgresAdapter } from '@keelwerk/adapter-postgres';",
    "import { env, secret } from '@keelwerk/core';",
    "import { libraryApp } from '@keelwerk/testing/fixtures';",
    '',
    'export default {',
    '  apps: [libraryApp],',
    `  infrastructure: [postgresAdapter({ ownerUrl: '${ownerUrl}' })],`,
    "  control: { adapter: 'postgres', url: env('KW_TEST_URL') },",
    "  placements: { main: { adapter: 'postgres', strategy: 'shared-tables', url: env('KW_TEST_URL') } },",
    "  keys: { masterKey: secret('KW_KEY') },",
    '};',
    '',
  ].join('\n');

const groups = ['dead-letters', 'parked-streams', 'consumer-leases', 'paused-queues'];

describe('doctor over a deployment on PostgreSQL prepared with the four work conditions', () => {
  let postgres: Awaited<ReturnType<typeof startPostgres>>;
  let runtime: Awaited<ReturnType<typeof startTestRuntime<typeof libraryApp, 'acme'>>> | undefined;

  beforeAll(async () => {
    postgres = await startPostgres();
    // Doctor reads the lease age against the real time: the runtime's clock runs two minutes behind it.
    const behind = { now: () => Temporal.Now.instant().subtract({ minutes: 2 }) };
    runtime = await startTestRuntime(libraryApp, {
      external: {
        factory: postgresAdapter({ ownerUrl: postgres.adminUrl }),
        url: postgres.appUrl,
      },
      tenants: ['acme'],
      clock: behind,
    });
    const control = runtime.control;
    await control.adapter.unit(control.namespace, { level: 'deployment' }, async (unit) =>
      unit.pauses?.pause({
        namespaceId: null,
        queue: 'mail',
        scopeId: null,
        pausedBy: { kind: 'operator', id: 'ada', via: 'test' },
        reason: 'the provider is down',
        pausedAt: behind.now(),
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
        createdAt: behind.now(),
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
  });

  afterEach(removeTrees);

  afterAll(async () => {
    await runtime?.stop(1000);
    await postgres?.stop();
  });

  test('keelwerk doctor prints the four lines against a PostgreSQL deployment prepared with them', async () => {
    const result = await runDoctorCommand(['--output', 'json'], configOf(postgres.adminUrl), {
      soundProject: true,
      environment: Object.fromEntries([['KW_TEST_URL', postgres.appUrl]]),
    });
    const found = (JSON.parse(result.stdout) as DoctorFinding[]).filter((entry) =>
      groups.includes(entry.check),
    );
    expect(found.map((entry) => [entry.check, entry.severity])).toEqual([
      ['dead-letters', 'warning'],
      ['parked-streams', 'warning'],
      ['consumer-leases', 'note'],
      ['paused-queues', 'note'],
    ]);
    expect(found.map((entry) => entry.message)).toEqual([
      expect.stringContaining('1 dead job in the queue inspected'),
      expect.stringContaining('1 stream parked for the consumer test.park'),
      expect.stringContaining('the lease of the consumer test.gone'),
      expect.stringContaining('the queue mail is paused in every namespace'),
    ]);
    expect(result.stdout).not.toContain(new URL(postgres.appUrl).password);
  });
});
