import { expect, test, vi } from 'vitest';
import type { StoredJob } from '../storage/stored-job.ts';
import type { HeldJob } from './held-job.ts';
import { queueFetcher } from './queue-fetcher.ts';
import type { QueueSource } from './queue-source.ts';

/** The answers of the next takes, in order; an empty answer after that. */
const seam = vi.hoisted(() => ({ answers: [] as unknown[] }));
vi.mock('./take-batch.ts', () => ({
  takeBatch: () =>
    Promise.resolve(seam.answers.shift() ?? { jobs: [], skippedLanes: 0, promoted: 0 }),
}));

const source = { namespace: { id: 'n1' } } as unknown as QueueSource;
const attemptOf = (attempt: number) =>
  ({ id: 'job-1', queue: 'effects', attempt: { jobId: 'job-1', attempt } }) as unknown as StoredJob;

test('a job taken again while an older attempt runs aborts the older one as lease-lost, and its end leaves the newer entry in the map', async () => {
  seam.answers = [
    { jobs: [attemptOf(1)], skippedLanes: 0, promoted: 0 },
    { jobs: [attemptOf(2)], skippedLanes: 0, promoted: 0 },
  ];
  const held = new Map<string, HeldJob>();
  const key = 'n1/job-1';
  const ends = new Map<number, () => void>();
  const signals = new Map<number, AbortSignal>();
  const atSecondStart: unknown[] = [];
  const handler = (given: { stored: StoredJob; signal: AbortSignal }): Promise<void> => {
    const { attempt } = given.stored.attempt;
    signals.set(attempt, given.signal);
    if (attempt === 2) atSecondStart.push(signals.get(1)?.aborted, signals.get(1)?.reason);
    const end = Promise.withResolvers<void>();
    ends.set(attempt, end.resolve);
    return end.promise;
  };
  const fetcher = queueFetcher({
    queue: 'effects',
    handler,
    options: { slots: 2, capabilitySets: [], revision: 1 },
    kernel: {
      sources: [source],
      worker: 'p-1',
      clock: { now: () => Temporal.Now.instant() },
      log: { warn: () => undefined, error: () => undefined },
      writer: {},
      pauses: { list: async () => [] },
    },
    held,
    readiness: { ready: async () => true, recheck: () => undefined },
    hooks: {
      took: () => undefined,
      settled: () => undefined,
      changed: () => undefined,
      tick: () => undefined,
    },
  } as unknown as Parameters<typeof queueFetcher>[0]);
  await fetcher.tick(Temporal.Now.instant());
  expect(signals.size).toBe(2);
  expect(atSecondStart[0]).toBe(true);
  expect(atSecondStart[1]).toMatchObject({ code: 'core.job_lease_lost' });
  const newer = held.get(key);
  expect(newer?.job.stored.attempt.attempt).toBe(2);
  ends.get(1)?.();
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(held.get(key)).toBe(newer);
  expect(signals.get(2)?.aborted).toBe(false);
  ends.get(2)?.();
  await new Promise<void>((resolve) => setImmediate(resolve));
  expect(held.has(key)).toBe(false);
});
