import { lostLeaseWireError, type WireError } from '@keelwerk/core';
import { afterAll, afterEach, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { acmeScope, askCloseAll, lendBook, startWatched, statsOf } from './support/worker-kit.ts';

/** The one taker the test lets through while it makes the command job lose its leases. */
const loser = 'probe.losing';
const namespaceScope = { level: 'namespace', reason: 'test' } as const;
/** A retryable failure as the old rule could store it at a job's death. */
const unavailable: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'The command failed with core.unavailable.',
  retryable: true,
  requestId: '',
};

const { runtime, spy } = await startWatched({ workers: true });
afterAll(() => runtime.stop());
afterEach(() => {
  spy.refuseTake = undefined;
});

const scope = acmeScope(runtime);
const step = (milliseconds: number) => runtime.advanceTo(runtime.clock.now().add({ milliseconds }));
const receiptOf = (commandId: string) =>
  runtime.adapter.unit(runtime.namespace, scope, (unit) => unit.receipts.get(commandId));
/** Of the command queue: due, running, queued and dead. */
async function counts() {
  const stats = await statsOf(runtime, 'commands');
  return [stats?.due, stats?.running, stats?.queued, stats?.dead];
}
async function recordOf(id: string) {
  const [record] = await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) =>
    unit.jobs.inspect({ id, limit: 1 }),
  );
  return record;
}

/** How many loans are open: the command of the job closes them when it runs. */
async function openLoans(): Promise<number> {
  const entry = conformanceApp.registry.entities.get('loans.loan');
  if (entry === undefined) throw new Error('no loans.loan');
  const found = await runtime.adapter.unit(runtime.namespace, scope, (unit) =>
    unit.rows.find(entry.descriptor, {}),
  );
  return found.rows.filter((row) => row.state === 'open').length;
}

test.each([
  {
    stored: 'the lost-lease error',
    error: lostLeaseWireError,
    commandId: '00000000-0000-7000-8000-000000000042',
  },
  {
    stored: 'a retryable error',
    error: unavailable,
    commandId: '00000000-0000-7000-8000-000000000043',
  },
])(
  'a dead job whose receipt was stored failed by the old rule with $stored: its replay ends it failed with that error at once and runs nothing',
  {
    timeout: 60_000,
  },
  async ({ error, commandId }) => {
    spy.refuseTake = (_queue, worker) => worker !== loser;
    await lendBook(runtime, `Dune ${commandId.slice(-2)}`);
    expect((await askCloseAll(runtime, commandId)).ok).toBe(true);
    for (let loss = 1; loss <= 3; loss += 1) {
      await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) =>
        unit.jobs.take('commands', loser, {
          limit: 1,
          capabilitySets: [''],
          maxRevision: 1000,
          leaseMs: 1,
        }),
      );
      expect(await step(10)).toBe(0);
    }
    spy.refuseTake = undefined;
    await step(100_000);
    const id = spy.takes
      .flatMap((take) => take.jobs)
      .find((job) => 'action' in job.run && job.run.commandId === commandId)?.id;
    if (id === undefined) throw new Error('no job was taken');
    expect((await recordOf(id))?.kept?.state).toBe('dead');
    // The receipt as the old rule stored it: failed with the error the job died of.
    const stored = await receiptOf(commandId);
    expect(stored?.status).toBe('accepted');
    if (stored === undefined) throw new Error('the command has no receipt');
    const failure = { ok: false, error } as const;
    await runtime.adapter.unit(runtime.namespace, scope, (unit) =>
      unit.receipts.complete(commandId, failure, stored.expiresAt),
    );
    const failed = await receiptOf(commandId);
    expect(failed).toMatchObject({ status: 'failed', outcome: failure });
    const loans = await openLoans();
    await runtime.adapter.unit(runtime.namespace, namespaceScope, (unit) => unit.jobs.replay(id));
    // The replayed job is taken once and answers the stored failure: its command did not run again.
    expect(await step(100_000)).toBe(1);
    expect(await openLoans()).toBe(loans);
    expect(await receiptOf(commandId)).toEqual(failed);
    expect(await counts()).toEqual([0, 0, 0, 0]);
    const record = await recordOf(id);
    expect(record?.kept).toBeNull();
    expect(record?.finished).toMatchObject({ outcome: 'failed', error: { code: error.code } });
    // Three lease times later the job has not come back: nothing ran, nothing is retried or dead.
    await step(400_000);
    expect(await counts()).toEqual([0, 0, 0, 0]);
    expect(await openLoans()).toBe(loans);
    expect(await receiptOf(commandId)).toEqual(failed);
  },
);
