import type { JobOutcome } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { JobDeadLetterKit, JobDeadLetterSubject } from './job-dead-letter-kit.ts';
import { jobDeadLetterKit } from './job-dead-letter-kit.ts';
import { storedJob } from './stored-job.ts';

const { tenantA, tenantB } = conformanceScopes;
const namespaceScope = { level: 'namespace', reason: 'conformance' } as const;
const lineage = { depth: 2, origin: 'e0' };

function replayCases(k: JobDeadLetterKit): void {
  const { enqueue, take, finish, only, inputs, bury, replay, recordOf, stateOf, killed, fifo } = k;
  const dead: JobOutcome = { kind: 'dead', error: k.failure('died') };

  test('replay makes a dead job available with attempt 0 and lost leases 0, keeps its input, causation and lineage, and removes its history', async () => {
    const causation = { eventId: 'e1', commandId: 'c1', lineage };
    const id = await killed(storedJob({ run: { action: 'a', input: 7 }, causation }));
    const before = await recordOf(id);
    expect(before.kept).toMatchObject({ attempt: 3, lostLeases: 3 });
    expect(before.finished?.outcome).toBe('dead');
    expect(await replay(id)).toBe(true);
    const after = await recordOf(id);
    expect(after.kept).toMatchObject({
      state: 'available',
      attempt: 0,
      lostLeases: 0,
      startedAt: null,
      causation,
    });
    expect(after.finished).toBeNull();
    const taken = only(await take('w5'));
    expect(inputs([taken])).toEqual([7]);
    expect(taken.attempt.attempt).toBe(1);
  });

  test('replay of a FIFO dead job with no live job of its key is available', async () => {
    const id = await bury(fifo(1));
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('available');
  });

  test('replay of a FIFO dead job waits while a live job of its key is kept, and still waits while that job runs', async () => {
    const [first] = await enqueue([fifo(1)]);
    const head = only(await take('w1'));
    expect(await finish(head, 'w1', dead)).toBe(true);
    const [second] = await enqueue([fifo(2)]);
    if (first === undefined || second === undefined) throw new Error('no ids');
    expect(await stateOf(second)).toBe('available');
    expect(await replay(first)).toBe(true);
    expect(await stateOf(first)).toBe('waiting');
    expect(inputs(await take('w2'))).toEqual([2]);
    expect(await stateOf(second)).toBe('running');
    expect(await stateOf(first)).toBe('waiting');
  });

  test('a waiting replay is released when the live job of its key ends', async () => {
    const id = await bury(fifo(1));
    const [live] = await enqueue([fifo(2)]);
    if (live === undefined) throw new Error('no id');
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('waiting');
    const job = only(await take('w1'));
    expect(inputs([job])).toEqual([2]);
    expect(await finish(job, 'w1', { kind: 'succeeded' })).toBe(true);
    expect(await stateOf(id)).toBe('available');
    expect(inputs(await take('w2'))).toEqual([1]);
  });

  test('replay of a FIFO dead job waits while a running job of its key holds it', async () => {
    const [head] = await enqueue([fifo(1)]);
    if (head === undefined) throw new Error('no id');
    only(await take('w1'));
    expect(await stateOf(head)).toBe('running');
    const id = await bury(fifo(2));
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('waiting');
    expect(await take('w2')).toEqual([]);
  });

  test('replay of a FIFO dead job waits while a scheduled job of its key is kept', async () => {
    const [head] = await enqueue([fifo(1, { runAt: k.now().add({ hours: 1 }) })]);
    if (head === undefined) throw new Error('no id');
    expect(await stateOf(head)).toBe('scheduled');
    const id = await bury(fifo(2));
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('waiting');
    expect(await take('w1')).toEqual([]);
  });

  test('replay of a keyed job that is not FIFO is available beside a live job of its key', async () => {
    const append = { value: 'k', onConflict: 'append' } as const;
    const [live] = await enqueue([storedJob({ key: append })]);
    if (live === undefined) throw new Error('no id');
    const id = await bury(storedJob({ key: append }));
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('available');
    expect(await stateOf(live)).toBe('available');
  });

  test('replay answers false for an unknown id, a running job and a second time', async () => {
    expect(await replay('999999')).toBe(false);
    const [live] = await enqueue([storedJob()]);
    if (live === undefined) throw new Error('no id');
    only(await take('w1'));
    expect(await replay(live)).toBe(false);
    expect(await stateOf(live)).toBe('running');
    const id = await bury();
    expect(await replay(id)).toBe(true);
    expect(await replay(id)).toBe(false);
  });

  test('a waiting replay counts nothing in its lane: once its key has run, a take of one lane reaches the next lane', async () => {
    const high = (n: number) => fifo(n, { priority: 'high' });
    const id = await bury(high(1));
    await enqueue([high(2)]);
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('waiting');
    const live = only(await take('w1', { lanes: 1 }));
    expect(inputs([live])).toEqual([2]);
    expect(await finish(live, 'w1', { kind: 'succeeded' })).toBe(true);
    const replayed = only(await take('w2', { lanes: 1 }));
    expect(inputs([replayed])).toEqual([1]);
    expect(await finish(replayed, 'w2', { kind: 'succeeded' })).toBe(true);
    await enqueue([storedJob({ run: { action: 'a', input: 3 } })]);
    expect(inputs(await take('w3', { lanes: 1 }))).toEqual([3]);
  });

  test('replay of a FIFO dead job is available beside a live job of its key in another lane', async () => {
    const id = await bury(fifo(1, { priority: 'high' }));
    const [live] = await enqueue([fifo(2)]);
    if (live === undefined) throw new Error('no id');
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('available');
    expect(await stateOf(live)).toBe('available');
  });
}

function discardAndBuryCases(subject: JobDeadLetterSubject, k: JobDeadLetterKit): void {
  const {
    failure,
    buriedError,
    enqueue,
    take,
    finish,
    only,
    inputs,
    bury,
    replay,
    discard,
    recordOf,
    stateOf,
    laneOf,
    fifo,
  } = k;

  test('discard removes a dead job, keeps its history row and answers false the second time', async () => {
    const id = await bury();
    expect(await discard(id, failure('other'))).toBe(true);
    const record = await recordOf(id);
    expect(record.kept).toBeNull();
    expect(record.finished).toMatchObject({ outcome: 'dead', error: buriedError });
    expect(await discard(id)).toBe(false);
  });

  test('discard of a dead job whose history was purged writes it with its attempts, its start and the given error', async () => {
    const id = await k.killed(storedJob());
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeHistory(k.now().add({ hours: 1 }), 10),
    );
    expect(purged.removed).toBe(1);
    expect((await recordOf(id)).finished).toBeNull();
    const error = failure('discarded');
    expect(await discard(id, error)).toBe(true);
    const { finished } = await recordOf(id);
    expect(finished).toMatchObject({ outcome: 'dead', attempts: 3, error });
    expect(finished?.startedAt).not.toBeNull();
  });

  test('discard answers false for a live job', async () => {
    const [live] = await enqueue([storedJob()]);
    if (live === undefined) throw new Error('no id');
    expect(await discard(live)).toBe(false);
    expect(await discard('999999')).toBe(false);
    expect(await stateOf(live)).toBe('available');
  });

  test('bury keeps a dead row with attempt 0 and a dead history row with the error, queues nothing and takes nothing', async () => {
    const id = await bury();
    const record = await recordOf(id);
    expect(record.kept).toMatchObject({ state: 'dead', attempt: 0, worker: null });
    expect(record.finished).toMatchObject({
      outcome: 'dead',
      attempts: 0,
      startedAt: null,
      error: buriedError,
    });
    expect(await laneOf()).toMatchObject({ due: 0, queued: 0, dead: 1, running: 0 });
    expect(await take('w1')).toEqual([]);
  });

  test('bury takes no queued cap: a queue over the cap of the spec still commits it', async () => {
    await enqueue([storedJob(), storedJob()]);
    const id = await bury(storedJob({ queuedCap: 1 }));
    expect(await stateOf(id)).toBe('dead');
  });

  test('bury upserts the lane with the spec cap', async () => {
    await bury(storedJob({ laneCap: 3 }));
    expect((await laneOf())?.cap).toBe(3);
    await bury(storedJob({ laneCap: 5 }));
    expect((await laneOf())?.cap).toBe(5);
  });

  test('bury ignores the key: a live job of the same key stays and the buried one is not its follower', async () => {
    const keep = { value: 'k', onConflict: 'keep' } as const;
    const [live] = await enqueue([fifo(1, { key: keep })]);
    if (live === undefined) throw new Error('no id');
    const id = await bury(fifo(2, { key: keep }));
    expect(id).not.toBe(live);
    expect(await stateOf(id)).toBe('dead');
    expect(await stateOf(live)).toBe('available');
    const job = only(await take('w1'));
    expect(await finish(job, 'w1', { kind: 'succeeded' })).toBe(true);
    expect(await stateOf(id)).toBe('dead');
  });

  test('a replayed job runs at once even when its spec was set to run later', async () => {
    const id = await bury(
      storedJob({ run: { action: 'a', input: 4 }, runAt: k.now().add({ hours: 1 }) }),
    );
    expect(await replay(id)).toBe(true);
    expect(await stateOf(id)).toBe('available');
    expect(await laneOf()).toMatchObject({ due: 1 });
    expect(inputs(await take('w1'))).toEqual([4]);
  });

  test('a buried job can be replayed and taken', async () => {
    const id = await bury(storedJob({ run: { action: 'a', input: 9 } }));
    expect(await replay(id)).toBe(true);
    expect(inputs(await take('w1'))).toEqual([9]);
  });

  test('replay and discard reach the dead jobs of the unit scope only, a namespace unit reaches every scope', async () => {
    const id = await bury();
    expect(await subject.run(tenantB, (unit) => unit.jobs.replay(id))).toBe(false);
    expect(await subject.run(tenantB, (unit) => unit.jobs.discard(id, buriedError))).toBe(false);
    expect(await stateOf(id)).toBe('dead');
    expect(await subject.run(namespaceScope, (unit) => unit.jobs.replay(id))).toBe(true);
    expect(await stateOf(id)).toBe('available');
    const other = await bury();
    expect(await subject.run(namespaceScope, (unit) => unit.jobs.discard(other, buriedError))).toBe(
      true,
    );
    expect((await recordOf(other)).kept).toBeNull();
  });

  test('replay and discard answer false for an id that is no number', async () => {
    expect(await replay('abc')).toBe(false);
    expect(await discard('1; drop')).toBe(false);
  });

  test('in a read-only unit replay, discard and bury throw', async () => {
    const id = await bury();
    await expect(subject.read(tenantA, (unit) => unit.jobs.replay(id))).rejects.toThrow();
    await expect(
      subject.read(tenantA, (unit) => unit.jobs.discard(id, buriedError)),
    ).rejects.toThrow();
    await expect(
      subject.read(tenantA, (unit) => unit.jobs.bury(storedJob(), buriedError)),
    ).rejects.toThrow();
    expect(await stateOf(id)).toBe('dead');
  });

  test('replay and discard answer false for an id with a leading zero', async () => {
    const id = await bury();
    expect(await replay(`0${id}`)).toBe(false);
    expect(await discard(`0${id}`)).toBe(false);
    expect(await stateOf(id)).toBe('dead');
  });

  test('replay and discard answer false for an id past the bigint range', async () => {
    expect(await replay('9223372036854775808')).toBe(false);
    expect(await discard('9223372036854775808')).toBe(false);
  });
}

/**
 * `JobStore.replay`, `discard` and `bury` (9.5.4, 7.7) against the job store of every adapter: a dead
 * letter put back to work (waiting behind a live job of its FIFO key), removed with its history row
 * kept, or kept without ever being queued.
 */
export function jobDeadLetterCases(subject: JobDeadLetterSubject): void {
  const kit = jobDeadLetterKit(subject);
  replayCases(kit);
  discardAndBuryCases(subject, kit);
}
