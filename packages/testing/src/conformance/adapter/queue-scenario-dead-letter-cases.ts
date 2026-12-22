import type { JobId, WireError } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import type { QueueScenarioKit } from './queue-scenario-kit.ts';

const { tenantA } = conformanceScopes;
/** A lease lasts three heartbeats of ten seconds; this is past it. */
const pastLease = 31_000;
const discarded: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'discarded',
  retryable: true,
  requestId: 'r',
};

/** Replaying and discarding a dead letter (9.5.4, 14.3.9), through the kernel queue. */
export function queueScenarioDeadLetterCases(
  kit: () => QueueScenarioKit,
  subject: Pick<ConformanceSubject, 'run' | 'read'>,
): void {
  /** Three lost leases make job 1 a dead letter; w4 is up, idle, and every held attempt is fenced. */
  const deadLetter = async (k: QueueScenarioKit): Promise<JobId> => {
    const [id] = await k.enqueue([k.job(1)]);
    if (id === undefined) throw new Error('no id');
    k.script(1, ['hold', 'hold', 'hold', 'succeed']);
    for (const [index, worker] of ['w1', 'w2', 'w3'].entries()) {
      const started = await k.worker(worker, 1);
      await k.until(() => k.runs.length === index + 1);
      started.cut();
      k.clock().advance(pastLease);
    }
    await k.worker('w4');
    await k.until(async () => {
      const stats = await k.stats();
      return stats?.running === 0 && stats.due === 0 && stats.queued === 0;
    });
    k.resume(1);
    await k.until(() => k.runs.every((run) => run.end === 'fenced'));
    return id;
  };
  const recordOf = async (id: JobId) => {
    const [record] = await subject.read(tenantA, (unit) => unit.jobs.inspect({ id, limit: 1 }));
    return record;
  };

  test('a dead letter replayed runs again, and its success replaces the dead history', {
    timeout: 60_000,
  }, async () => {
    const k = kit();
    const id = await deadLetter(k);
    expect((await recordOf(id))?.finished).toMatchObject({ outcome: 'dead' });
    k.script(1, ['succeed']);
    expect(await subject.run(tenantA, (unit) => unit.jobs.replay(id))).toBe(true);
    await k.until(() => k.runs[3]?.end === 'completed');
    expect(k.runs.map((run) => run.attempt)).toEqual([1, 2, 3, 1]);
    expect(await k.written()).toEqual(['1/1']);
    expect(await recordOf(id)).toMatchObject({
      kept: null,
      finished: { outcome: 'succeeded', attempts: 1 },
    });
  });

  test('a dead letter discarded never runs again and the worker stays idle', {
    timeout: 60_000,
  }, async () => {
    const k = kit();
    const id = await deadLetter(k);
    expect(await subject.run(tenantA, (unit) => unit.jobs.discard(id, discarded))).toBe(true);
    await k.swept();
    expect(await k.probeTake()).toEqual([]);
    expect(k.runs).toHaveLength(3);
    expect(await k.written()).toEqual([]);
    expect((await recordOf(id))?.kept).toBeNull();
    expect(await subject.run(tenantA, (unit) => unit.jobs.replay(id))).toBe(false);
  });
}
