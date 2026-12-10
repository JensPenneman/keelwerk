import type { Job } from '@keelwerk/core';
import { afterAll, afterEach, describe, expect, test } from 'vitest';
import { enqueueAll, jobSpecOf, ownQueue, startWatched } from './support/worker-kit.ts';

const { runtime, spy } = await startWatched();
afterAll(() => runtime.stop());

/** Every attempt a test started: a failed test leaves none running into the next. */
const running: (() => void)[] = [];
afterEach(() => {
  spy.heartbeat = undefined;
  for (const release of running.splice(0)) release();
});

const slots = { slots: 2, capabilitySets: [''], revision: 1 };
const leaseSeconds = 30;

/**
 * One process takes its own job twice: the first attempt's renewal fails (the store is away), the
 * clock passes the 30 second lease, and the next take reclaims the job for the same worker. Both
 * handlers wait for a release the test holds; the first ignores its signal, as a handler may.
 */
async function retaken(queueName: string, expireInSeconds?: number) {
  const t0 = runtime.clock.now();
  const queue = ownQueue(runtime);
  let jobId = '';
  const attempts: {
    readonly signal: AbortSignal;
    readonly release: () => void;
  }[] = [];
  const starts = [
    Promise.withResolvers<void>(),
    Promise.withResolvers<void>(),
    Promise.withResolvers<void>(),
  ];
  // What the first attempt's signal said when the second attempt's handler began.
  const atSecondStart: { aborted: boolean; reason: unknown }[] = [];
  const handler = (job: Job): Promise<void> => {
    const ended = Promise.withResolvers<void>();
    attempts.push({ signal: job.signal, release: ended.resolve });
    running.push(ended.resolve);
    jobId = job.stored.id;
    if (job.stored.attempt.attempt === 2) {
      const first = attempts[0]?.signal;
      atSecondStart.push({ aborted: first?.aborted === true, reason: first?.reason });
    }
    starts[job.stored.attempt.attempt - 1]?.resolve();
    // A retry after the second attempt's timeout is taken at the pinned clock: it ends at once.
    if (job.stored.attempt.attempt > 2) ended.resolve();
    return ended.promise;
  };
  await queue.work(queueName, handler, slots);
  await enqueueAll(runtime, queue, [
    jobSpecOf(runtime, {
      queue: queueName,
      ...(expireInSeconds === undefined ? {} : { expireInSeconds }),
    }),
  ]);
  queue.probe.wake();
  await starts[0]?.promise;
  const first = attempts[0];
  if (first === undefined) throw new Error('the first attempt did not start');
  // The renewal throws: the lease is not renewed and the attempt is not told.
  spy.heartbeat = () => {
    throw new Error('the store is away');
  };
  await runtime.advanceTo(t0.add({ seconds: leaseSeconds + 1 }));
  queue.probe.wake();
  await starts[1]?.promise;
  const second = attempts[1];
  if (second === undefined) throw new Error('the second attempt did not start');
  const tookJob = (queueNames: string) =>
    spy.takes.filter((take) => take.queue === queueNames && take.jobs.length > 0);
  return {
    t0,
    queue,
    jobIdOf: () => jobId,
    first,
    second,
    third: starts[2]?.promise,
    attempts,
    atSecondStart,
    tookJob,
  };
}

describe('a process that takes its own job again after the first attempt lost its lease', () => {
  test('aborts the first attempt as lease-lost when the second begins', async () => {
    const { queue, first, second, atSecondStart, tookJob } = await retaken('retake-abort');
    spy.heartbeat = undefined;
    expect(tookJob('retake-abort').map((take) => take.jobs[0]?.attempt.attempt)).toEqual([1, 2]);
    expect(atSecondStart[0]?.aborted).toBe(true);
    expect(atSecondStart[0]?.reason).toMatchObject({ code: 'core.job_lease_lost' });
    first.release();
    second.release();
    await queue.probe.idle();
  });

  test('is not idle while the second attempt runs, after the first one ended', async () => {
    const { queue, first, second } = await retaken('retake-idle');
    spy.heartbeat = undefined;
    first.release();
    // One turn of the event loop: the first attempt's clean-up has run.
    await new Promise<void>((resolve) => setImmediate(resolve));
    let idle = false;
    const answered = queue.probe.idle().then(() => {
      idle = true;
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(idle).toBe(false);
    second.release();
    await answered;
  });

  test('renews the second attempt and takes the job no third time', async () => {
    const { t0, queue, jobIdOf, first, second, third, attempts, tookJob } =
      await retaken('retake-renew');
    first.release();
    const beats: number[] = [];
    const beat = Promise.withResolvers<void>();
    spy.heartbeat = (attempts) => {
      for (const attempt of attempts) {
        if (attempt.jobId !== jobIdOf()) continue;
        beats.push(attempt.attempt);
        beat.resolve();
      }
      return undefined;
    };
    // 31 s after the second take (made at the clock of the first pin): the renewal is due and
    // goes to the store before any take of the sweep, so the lease is not reclaimed.
    await runtime.advanceTo(t0.add({ seconds: 2 * leaseSeconds + 2 }));
    queue.probe.wake();
    // Ends with the renewal, or with a third attempt where the second was not renewed.
    await Promise.race([beat.promise, third]);
    expect(beats).toContain(2);
    second.release();
    for (const attempt of attempts) attempt.release();
    await queue.probe.idle();
    spy.heartbeat = undefined;
    expect(tookJob('retake-renew').map((take) => take.jobs[0]?.attempt.attempt)).toEqual([1, 2]);
  });

  test('enforces expireInSeconds on the second attempt', async () => {
    const { t0, queue, first, second } = await retaken('retake-expiry', 60);
    first.release();
    await new Promise<void>((resolve) => setImmediate(resolve));
    // The second attempt began 31 s in: its expiry falls at 91 s.
    await runtime.advanceTo(t0.add({ seconds: 92 }));
    queue.probe.wake();
    expect(second.signal.reason).toMatchObject({ code: 'core.timeout' });
    second.release();
    await queue.probe.idle();
  });
});
