import type { JobOutcome } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { JobDeadLetterSubject } from './job-dead-letter-kit.ts';
import { jobDeadLetterKit } from './job-dead-letter-kit.ts';
import { storedJob } from './stored-job.ts';

const { tenantA } = conformanceScopes;

/**
 * `JobStore.replay`, `discard` and `bury` (9.5.4, 7.7) against the limits live jobs run under,
 * on the job store of every adapter: an available replay counts once in its lane, a buried job
 * keeps its group, and neither a discard nor a purge of a dead FIFO job frees a second job of its key,
 * while the purge of a live head, a scheduled one too, releases its follower and that of a waiting follower releases nothing.
 * A head purged with its follower releases the key's next kept job, and neither is still counted in their lane.
 */
export function jobDeadLetterLimitCases(subject: JobDeadLetterSubject): void {
  const {
    failure,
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
    fifo,
    now,
  } = jobDeadLetterKit(subject);
  const dead: JobOutcome = { kind: 'dead', error: failure('died') };

  test('an available replay counts once in its lane: once it has run, a take of one lane reaches the next lane', async () => {
    const id = await bury(storedJob({ run: { action: 'a', input: 1 }, priority: 'high' }));
    expect(await replay(id)).toBe(true);
    const replayed = only(await take('w1', { lanes: 1 }));
    expect(inputs([replayed])).toEqual([1]);
    expect(await finish(replayed, 'w1', { kind: 'succeeded' })).toBe(true);
    await enqueue([storedJob({ run: { action: 'a', input: 2 } })]);
    expect(inputs(await take('w2', { lanes: 1 }))).toEqual([2]);
  });

  test('a buried job keeps its group: replayed, it waits for the group slot', async () => {
    const grouped = (n: number) =>
      storedJob({ run: { action: 'a', input: n }, group: { id: 'g', concurrency: 1 } });
    const id = await bury(grouped(1));
    expect((await recordOf(id)).kept?.group).toMatchObject({ concurrency: 1 });
    await enqueue([grouped(2)]);
    const running = only(await take('w1'));
    expect(inputs([running])).toEqual([2]);
    expect(await replay(id)).toBe(true);
    expect(await take('w2')).toEqual([]);
    expect(await finish(running, 'w1', { kind: 'succeeded' })).toBe(true);
    expect(inputs(await take('w2'))).toEqual([1]);
  });

  test('discard of a dead FIFO head frees no second follower', async () => {
    const [first, second, third] = await enqueue([fifo(1), fifo(2), fifo(3)]);
    if (first === undefined || second === undefined || third === undefined)
      throw new Error('no ids');
    const head = only(await take('w1'));
    expect(await finish(head, 'w1', dead)).toBe(true);
    expect(await stateOf(second)).toBe('available');
    expect(await stateOf(third)).toBe('waiting');
    expect(await discard(first)).toBe(true);
    expect(await stateOf(third)).toBe('waiting');
  });

  test('the purge of a dead FIFO job frees no second head of its key: the follower waits while the head runs', async () => {
    const id = await bury(fifo(1, { principal: { resolver: 'conf', principalId: 'gone' } }));
    const [, follower] = await enqueue([fifo(2), fifo(3)]);
    if (follower === undefined) throw new Error('no id');
    expect(inputs([only(await take('w1'))])).toEqual([2]);
    expect(await stateOf(follower)).toBe('waiting');
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeForPrincipals(['gone'], ['commands']),
    );
    expect(purged).toEqual([{ queue: 'commands', run: { action: 'a', input: 1 } }]);
    expect((await recordOf(id)).kept).toBeNull();
    expect(await stateOf(follower)).toBe('waiting');
    expect(await take('w2')).toEqual([]);
  });

  test('the purge of a scheduled FIFO head releases its follower', async () => {
    const gone = { resolver: 'conf', principalId: 'gone' };
    const [head, follower] = await enqueue([
      fifo(1, { principal: gone, runAt: now().add({ hours: 1 }) }),
      fifo(2),
    ]);
    if (head === undefined || follower === undefined) throw new Error('no ids');
    expect(await stateOf(head)).toBe('scheduled');
    expect(await stateOf(follower)).toBe('waiting');
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeForPrincipals(['gone'], ['commands']),
    );
    expect(purged).toHaveLength(1);
    expect(await stateOf(follower)).toBe('available');
  });

  test('the purge of a waiting FIFO follower frees no job behind it: the next one waits while the head runs', async () => {
    const gone = { resolver: 'conf', principalId: 'gone' };
    const [, purgedFollower, next] = await enqueue([
      fifo(1),
      fifo(2, { principal: gone }),
      fifo(3),
    ]);
    if (purgedFollower === undefined || next === undefined) throw new Error('no ids');
    expect(inputs([only(await take('w1'))])).toEqual([1]);
    expect(await stateOf(purgedFollower)).toBe('waiting');
    expect(await stateOf(next)).toBe('waiting');
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeForPrincipals(['gone'], ['commands']),
    );
    expect(purged).toEqual([{ queue: 'commands', run: { action: 'a', input: 2 } }]);
    expect(await stateOf(next)).toBe('waiting');
    expect(await take('w2')).toEqual([]);
  });

  test('the purge of a FIFO head and its follower releases the next job of the key that stays', async () => {
    const gone = { resolver: 'conf', principalId: 'gone' };
    const [head, follower, next] = await enqueue([
      fifo(1, { principal: gone }),
      fifo(2, { principal: gone }),
      fifo(3),
    ]);
    if (head === undefined || follower === undefined || next === undefined)
      throw new Error('no ids');
    expect(await stateOf(head)).toBe('available');
    expect(await stateOf(follower)).toBe('waiting');
    expect(await stateOf(next)).toBe('waiting');
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeForPrincipals(['gone'], ['commands']),
    );
    expect(purged).toHaveLength(2);
    expect((await recordOf(head)).kept).toBeNull();
    expect((await recordOf(follower)).kept).toBeNull();
    expect(await stateOf(next)).toBe('available');
    expect(inputs([only(await take('w1'))])).toEqual([3]);
  });

  test('the purge of a FIFO head and its follower leaves nothing counted in their lane: a take of one lane reaches the next lane', async () => {
    const high = {
      principal: { resolver: 'conf', principalId: 'gone' },
      priority: 'high',
    } as const;
    await enqueue([fifo(1, high), fifo(2, high)]);
    const purged = await subject.run(tenantA, (unit) =>
      unit.jobs.purgeForPrincipals(['gone'], ['commands']),
    );
    expect(purged).toHaveLength(2);
    await enqueue([storedJob({ run: { action: 'a', input: 3 } })]);
    expect(inputs(await take('w1', { lanes: 1 }))).toEqual([3]);
  });
}
