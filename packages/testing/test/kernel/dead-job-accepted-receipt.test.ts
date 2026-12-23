import type { Receipt } from '@keelwerk/core';
import { afterAll, expect, test } from 'vitest';
import { acmeScope, jobOf, startWatched } from './support/worker-kit.ts';

const { runtime, spy } = await startWatched({ workers: true });
afterAll(() => runtime.stop());

const tenant = acmeScope(runtime);
const namespaceScope = { level: 'namespace', reason: 'test' } as const;
const commandId = '00000000-0000-7000-8000-000000000091';
/** A principal reference no resolver of the app resolves again: every run of the job fails, and not retryably. */
const ghost = { resolver: 'ghost.resolver', principalId: 'nobody' };
const run = { action: 'loans.closeAll', input: { borrower: 'bea' }, commandId };
/** The job's own receipt (its command id, action and principal reference), accepted. */
const accepted: Receipt = {
  commandId,
  action: run.action,
  fingerprint: 'its own',
  principal: ghost,
  principalResolver: ghost.resolver,
  principalId: ghost.principalId,
  status: 'accepted',
  outcome: null,
  apiVersion: '2026-11-04',
  request: { transport: 'job', remoteAddress: null, userAgent: null },
  clientId: null,
  clientSeq: null,
  expiresAt: runtime.clock.now().add({ hours: 24 }),
};
const receipt = () =>
  runtime.adapter.unit(runtime.namespace, tenant, (unit) => unit.receipts.get(commandId));

test('a command job with a dead letter target whose run fails for good ends dead with its input, its own receipt still accepted', async () => {
  const id = await runtime.adapter.unit(runtime.namespace, tenant, async (unit) => {
    await unit.receipts.put(accepted);
    return unit.jobs.enqueue(
      jobOf(runtime, {
        queue: 'commands',
        run,
        principal: ghost,
        causation: { commandId },
        deadLetter: 'commands-dead',
      }),
    );
  });
  const before = await receipt();
  expect(before?.status).toBe('accepted');
  await runtime.drainJobs();
  const ends = () =>
    spy.completions
      .filter((entry) => entry.attempt.jobId === id)
      .map((entry) => entry.outcome.kind);
  expect(ends()).toEqual(['dead']);
  const [record] = await runtime.adapter.unit(
    runtime.namespace,
    namespaceScope,
    (unit) => unit.jobs.inspect({ id, limit: 1 }),
    { readOnly: true },
  );
  expect(record?.kept).toMatchObject({ state: 'dead', deadLetter: 'commands-dead' });
  expect(await receipt()).toEqual(before);
  // Replayed, the dead job runs again with the input it was enqueued with, and ends the same way.
  await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) => unit.jobs.replay(id));
  await runtime.drainJobs();
  const runs = spy.takes.flatMap((take) => take.jobs).filter((job) => job.id === id);
  expect(runs.map((job) => job.run)).toEqual([run, run]);
  expect(ends()).toEqual(['dead', 'dead']);
  expect(await receipt()).toEqual(before);
});
