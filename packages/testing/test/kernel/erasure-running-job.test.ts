import { parseSealedValueText } from '@keelwerk/core';
import { afterEach, expect, test } from 'vitest';
import { pgliteQuery } from './support/dump-sections.ts';
import { bootQueues, stopQueues } from './support/erasure-queues-kit.ts';

afterEach(stopQueues);

test('a job of the subject that runs through the whole erasure is kept, and the key of its secret is tombstoned and destroyed', {
  timeout: 120_000,
}, async () => {
  // A worker holds the subject's job from before the erasure to after it, so no unit of the erasure
  // purges it and no purge answers its key; the erasure must still reach the key and complete.
  const booted = await bootQueues();
  await booted
    .userClient(booted.subject)
    .invoke('queues.stash', { note: 'held stash marker' as never }, { prefer: 'async' });
  await booted.runtime.drainJobs();
  const stashJobs = async () =>
    (await booted.framework('kw_jobs')).filter((row) =>
      JSON.stringify(row.input).includes('queues.stash'),
    );
  const [job] = await stashJobs();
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
  expect((await stashJobs()).map((row) => row.state)).toEqual(['running']);
  expect(
    records.flatMap((record) => (record.type === 'keyTombstone' ? [record.keyId] : [])),
  ).toContain(sealed?.keyId);
  expect(await opens()).toBeUndefined();
});
