import { parseSealedValueText } from '@keelwerk/core';
import { afterEach, expect, test } from 'vitest';
import { pgliteQuery } from './support/dump-sections.ts';
import { bootQueues, stopQueues } from './support/erasure-queues-kit.ts';

afterEach(stopQueues);

type Booted = Awaited<ReturnType<typeof bootQueues>>;

const stashJobs = async (booted: Booted) =>
  (await booted.framework('kw_jobs')).filter((row) =>
    JSON.stringify(row.input).includes('queues.stash'),
  );

/**
 * Boots the kit and lets a probe worker hold the subject's `queues.stash` job with a lease of an
 * hour: from before the erasure to after it, no unit of the erasure purges it.
 */
async function holdTheSubjectsJob() {
  const booted = await bootQueues();
  await booted
    .userClient(booted.subject)
    .invoke('queues.stash', { note: 'held stash marker' as never }, { prefer: 'async' });
  await booted.runtime.drainJobs();
  const [job] = await stashJobs(booted);
  const text = JSON.stringify(job?.input).match(/kwv1\.[^."\\]+\.[^."\\]+\.[^."\\]+/)?.[0];
  const sealed = parseSealedValueText(text ?? '');
  // The retry becomes due without the clock moving, and the probe takes it in the same unit, so no
  // worker takes it first.
  const query = pgliteQuery(booted.runtime.adapter);
  const [home] = await query("select schemaname from pg_tables where tablename = 'kw_jobs'");
  await query(
    `update "${String(home?.schemaname)}".kw_jobs set run_at = created_at where id = ${Number(job?.id)}`,
  );
  const taken = await booted.inTenant(async (unit) => {
    await unit.jobs.promote('commands', 10);
    return unit.jobs.take('commands', 'probe.taker', {
      limit: 1,
      capabilitySets: [''],
      maxRevision: Number(job?.revision),
      leaseMs: 3_600_000,
    });
  });
  expect(taken.jobs).toHaveLength(1);
  return { booted, job, sealed, held: taken.jobs[0] };
}

test('a job of the subject that runs through the whole erasure is kept, and the key of its secret is tombstoned and destroyed', {
  timeout: 120_000,
}, async () => {
  // A worker holds the subject's job from before the erasure to after it, so no unit of the erasure
  // purges it and no purge answers its key; the erasure must still reach the key and complete.
  const { booted, sealed } = await holdTheSubjectsJob();
  const opens = () =>
    booted.inTenant(async (unit) =>
      sealed === undefined ? undefined : await unit.keys.openValue(sealed),
    );
  expect(await opens()).toBeDefined();

  await booted.erase(booted.subject);

  const records = (
    await booted.runtime.control.adapter.unit(
      booted.runtime.control.namespace,
      { level: 'deployment' },
      (unit) => unit.ledger?.since(0n, 1000) ?? Promise.resolve([]),
      { readOnly: true },
    )
  ).map(({ record }) => record);
  expect(records.some((record) => record.type === 'erasureCompleted')).toBe(true);
  expect((await stashJobs(booted)).map((row) => row.state)).toEqual(['running']);
  expect(
    records.flatMap((record) => (record.type === 'keyTombstone' ? [record.keyId] : [])),
  ).toContain(sealed?.keyId);
  expect(await opens()).toBeUndefined();
});

test('the kept job, given back after the erasure, ends failed with a conflict at its next attempt', {
  timeout: 120_000,
}, async () => {
  // Its secret does not open after the erasure, so the attempt fails before the command runs and
  // makes no receipt.
  const { booted, job, held } = await holdTheSubjectsJob();
  if (held === undefined) throw new Error('the probe took no job');

  await booted.erase(booted.subject);

  // The probe gives its attempt back as a retry that is due now; a worker takes it.
  const givenBack = await booted.inTenant((unit) =>
    unit.jobs.complete(held.attempt, 'probe.taker', {
      kind: 'retry',
      at: booted.start,
      error: {
        kind: 'unavailable',
        code: 'core.unavailable',
        message: 'down',
        retryable: true,
        requestId: 'r',
      },
    }),
  );
  expect(givenBack).toBe(true);
  await booted.runtime.drainJobs();

  const history = (await booted.framework('kw_job_history')).filter(
    (row) => String(row.job_id) === String(job?.id),
  );
  expect(await stashJobs(booted)).toEqual([]);
  expect(history.map((row) => row.outcome)).toEqual(['failed']);
  expect((history[0]?.error as { code?: string } | undefined)?.code).toBe('core.conflict');
  expect(JSON.stringify(history)).not.toContain(booted.subject);
  const receipts = await booted.rowsOf('core.commandReceipt');
  expect(receipts.filter((row) => row.action === 'queues.stash')).toEqual([]);
  expect(booted.lines.filter((line) => JSON.stringify(line).includes(booted.subject))).toEqual([]);
});
