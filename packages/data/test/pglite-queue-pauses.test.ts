import { queuePauseCases } from '@keelwerk/testing';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import type { PgliteAdapter } from '../src/pglite/index.ts';
import { deploymentScope } from './support/deployment-scope.ts';
import { openClockedPglite } from './support/open-clocked-pglite.ts';
import { storeControlNamespace } from './support/store-control-namespace.ts';

let adapter: PgliteAdapter;

beforeAll(async () => {
  adapter = await openClockedPglite();
  await adapter.schema.provision(storeControlNamespace, []);
}, 120_000);

beforeEach(async () => {
  await adapter.asOwner(async (database) =>
    database.exec(`truncate "${storeControlNamespace.root}".kw_queue_pauses`),
  );
});

afterAll(async () => {
  await adapter.close(1000);
}, 60_000);

// The same store cases as the conformance suite and the PostgreSQL test, on the real control root.
queuePauseCases(
  {
    run: (scope, fn) => adapter.unit(storeControlNamespace, scope, fn),
    read: (scope, fn) => adapter.unit(storeControlNamespace, scope, fn, { readOnly: true }),
  },
  { table: true, jobs: false },
);

test('the stored row of a pause is pinned', async () => {
  await adapter.unit(storeControlNamespace, deploymentScope, async (unit) =>
    unit.pauses?.pause({
      namespaceId: 'ns-1',
      queue: 'commands',
      scopeId: '00000000-0000-4000-8000-0000000000c1',
      pausedBy: { kind: 'operator', id: 'op-1', via: 'socket' },
      reason: 'maintenance',
      pausedAt: Temporal.Instant.from('2026-11-19T10:00:00.123Z'),
    }),
  );
  const rows = await adapter.asOwner(
    async (database) =>
      (
        await database.query<Record<string, unknown>>(
          `select namespace_id as "namespaceId", queue, scope_id::text as "scopeId", paused_by::text as "pausedBy", reason, paused_at::text as "pausedAt" from "${storeControlNamespace.root}".kw_queue_pauses`,
        )
      ).rows,
  );
  expect(rows).toEqual([
    {
      namespaceId: 'ns-1',
      queue: 'commands',
      scopeId: '00000000-0000-4000-8000-0000000000c1',
      pausedBy: '{"id": "op-1", "via": "socket", "kind": "operator"}',
      reason: 'maintenance',
      pausedAt: '2026-11-19 10:00:00.123+00',
    },
  ]);
});
