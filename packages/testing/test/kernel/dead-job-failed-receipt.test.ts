import { lostLeaseWireError } from '@keelwerk/core';
import { afterAll, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import {
  acmeScope,
  askCloseAll,
  lendBook,
  startWatched,
  statsOf,
  workerStart,
} from './support/worker-kit.ts';

const commandId = '00000000-0000-7000-8000-000000000042';
/** The one taker the test lets through while it makes the command job lose its leases. */
const loser = 'probe.losing';
const at = (milliseconds: number): Temporal.Instant => workerStart.add({ milliseconds });

const { runtime, spy } = await startWatched({
  workers: true,
  configure: (watched) => {
    watched.refuseTake = (_queue, worker) => worker !== loser;
  },
});
afterAll(() => runtime.stop());

const scope = acmeScope(runtime);
const receipt = () =>
  runtime.adapter.unit(runtime.namespace, scope, (unit) => unit.receipts.get(commandId));

/** How many loans are open: the command of the job closes them when it runs. */
async function openLoans(): Promise<number> {
  const entry = conformanceApp.registry.entities.get('loans.loan');
  if (entry === undefined) throw new Error('no loans.loan');
  const found = await runtime.adapter.unit(runtime.namespace, scope, (unit) =>
    unit.rows.find(entry.descriptor, {}),
  );
  return found.rows.filter((row) => row.state === 'open').length;
}

test('a dead job whose receipt was stored failed by the old rule: its replay answers the stored failure and nothing runs twice (R163(3))', {
  timeout: 60_000,
}, async () => {
  await lendBook(runtime, 'Dune');
  expect((await askCloseAll(runtime, commandId)).ok).toBe(true);
  for (let loss = 1; loss <= 3; loss += 1) {
    await runtime.adapter.unit(runtime.namespace, { level: 'namespace', reason: 'test' }, (unit) =>
      unit.jobs.take('commands', loser, {
        limit: 1,
        capabilitySets: [''],
        maxRevision: 1000,
        leaseMs: 1,
      }),
    );
    expect(await runtime.advanceTo(at(10 * loss))).toBe(0);
  }
  spy.refuseTake = undefined;
  await runtime.advanceTo(at(100_000));
  expect((await statsOf(runtime, 'commands'))?.dead).toBe(1);
  expect((await receipt())?.status).toBe('accepted');
  // The receipt as the old rule stored it: failed with the lost-lease error.
  const stored = await receipt();
  if (stored === undefined) throw new Error('the command has no receipt');
  const failure = { ok: false, error: lostLeaseWireError } as const;
  await runtime.adapter.unit(runtime.namespace, scope, (unit) =>
    unit.receipts.complete(commandId, failure, stored.expiresAt),
  );
  const failed = await receipt();
  expect(failed).toMatchObject({ status: 'failed', outcome: failure });
  const jobId = spy.takes.flatMap((take) => take.jobs).at(-1)?.id;
  if (jobId === undefined) throw new Error('no job was taken');
  expect(await openLoans()).toBe(1);
  await runtime.adapter.unit(runtime.namespace, { level: 'namespace', reason: 'test' }, (unit) =>
    unit.jobs.replay(jobId),
  );
  // The replayed job is taken once and answers the stored failure: its command did not run again.
  expect(await runtime.advanceTo(at(200_000))).toBe(1);
  expect(await openLoans()).toBe(1);
  expect(await receipt()).toEqual(failed);
  const after = await statsOf(runtime, 'commands');
  // The stored failure carries the lost-lease code, which the worker reads as a lost lease of its own:
  // the replayed job completes nothing and waits for its lease, so only `due` is asserted.
  expect(after?.due).toBe(0);
});
