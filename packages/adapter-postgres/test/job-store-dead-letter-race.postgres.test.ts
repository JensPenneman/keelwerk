import type { JobStore, WireError } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { eventHarness } from './support/event-harness.ts';
import { spec, takeRequest, tenant } from './support/job-store-fixtures.ts';
import { lockLook } from './support/lock-look.ts';
import { taggedUnit } from './support/tagged-unit.ts';

const { adapter, clock, run, owner } = eventHarness('job_store_dead_race', 16);
const { untilEndedOrWaits } = lockLook(owner);
const buried: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'buried',
  retryable: true,
  requestId: 'r',
};

const inTenant = <T>(label: string, fn: (jobs: JobStore) => Promise<T>): Promise<T> =>
  taggedUnit(adapter(), clock, tenant(0), `job-store:${label}`, async (unit) => fn(unit.jobs));

const fifo = (n: number) =>
  spec(n, { ordering: 'fifo-per-key', key: { value: 'chain', onConflict: 'append' } });

/**
 * Runs `first` in an open unit, starts `second` in another unit inside it, and commits the first
 * once the second waits for a lock or has ended. Answers both answers and whether the wait was seen.
 */
async function overlapping<A, B>(
  label: string,
  first: (jobs: JobStore) => Promise<A>,
  second: (jobs: JobStore) => Promise<B>,
): Promise<{ readonly first: A; readonly second: B; readonly waited: boolean }> {
  let other: Promise<B> | undefined;
  let ended = false;
  let waited = false;
  const answer = await inTenant(`${label}-a`, async (jobs) => {
    const result = await first(jobs);
    other = inTenant(`${label}-b`, second).finally(() => {
      ended = true;
    });
    waited = await untilEndedOrWaits(() => ended, `${label}-b`);
    return result;
  });
  if (other === undefined) throw new Error('the second unit never started');
  return { first: answer, second: await other, waited };
}

describe('dead letters under concurrent units', () => {
  test('a replay while another replay of the job is open waits for it and answers false, and the lane counts the job once', async () => {
    const id = await run(tenant(0), (unit) => unit.jobs.bury(spec(1), buried));
    const answers = await overlapping(
      'replay-replay',
      (jobs) => jobs.replay(id),
      (jobs) => jobs.replay(id),
    );
    expect(answers).toEqual({ first: true, second: false, waited: true });
    const lanes = await run(tenant(0), (unit) => unit.jobs.lanes({ limit: 10 }));
    expect(lanes.find((lane) => lane.queue === 'commands')).toMatchObject({ due: 1 });
    // Counted once, the lane has no work left once its job has run: a take of one lane passes it.
    const takeOne = async () => {
      const taken = await run(tenant(0), (unit) =>
        unit.jobs.take('commands', 'w', { ...takeRequest(5), lanes: 1 }),
      );
      return taken.jobs;
    };
    const [replayed] = await takeOne();
    if (replayed === undefined) throw new Error('the replayed job was not taken');
    expect(replayed.id).toBe(id);
    const done = await run(tenant(0), (unit) =>
      unit.jobs.complete(replayed.attempt, 'w', { kind: 'succeeded' }),
    );
    expect(done).toBe(true);
    const next = await run(tenant(0), (unit) => unit.jobs.enqueue(spec(2, { priority: 'low' })));
    expect((await takeOne()).map((job) => job.id)).toEqual([next]);
  });

  test('a discard while a replay of the job is open waits for it, answers false and keeps the replayed job', async () => {
    const id = await run(tenant(0), (unit) => unit.jobs.bury(spec(2), buried));
    const answers = await overlapping(
      'replay-discard',
      (jobs) => jobs.replay(id),
      (jobs) => jobs.discard(id, buried),
    );
    expect(answers).toEqual({ first: true, second: false, waited: true });
    const taken = await run(tenant(0), (unit) => unit.jobs.take('commands', 'w', takeRequest(5)));
    expect(taken.jobs.map((job) => job.id)).toEqual([id]);
  });

  test('an append under the key while a FIFO replay is open waits for its key lock and follows the replayed job', async () => {
    const id = await run(tenant(0), (unit) => unit.jobs.bury(fifo(3), buried));
    const answers = await overlapping(
      'replay-append',
      (jobs) => jobs.replay(id),
      (jobs) => jobs.enqueue(fifo(4)),
    );
    expect(answers).toMatchObject({ first: true, waited: true });
    expect(answers.second).not.toBe(id);
    const taken = await run(tenant(0), (unit) => unit.jobs.take('commands', 'w', takeRequest(5)));
    expect(taken.jobs.map((job) => job.id)).toEqual([id]);
  });
});
