import type { JobRecord, StoredJobSpec, WireError } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { expect } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import { conformanceWait } from './conformance-wait.ts';
import { jobStoreHelpers } from './job-store-helpers.ts';
import { storedJob } from './stored-job.ts';

const { tenantA } = conformanceScopes;
const failure = (code: string): WireError => ({
  kind: 'unavailable',
  code: 'core.unavailable',
  message: code,
  retryable: true,
  requestId: 'r',
});
const buriedError = failure('buried');

/** What the dead-letter cases need of the subject. */
export type JobDeadLetterSubject = Pick<ConformanceSubject, 'run' | 'read' | 'clock'>;

/** The helpers of the dead-letter cases. */
export type JobDeadLetterKit = ReturnType<typeof jobDeadLetterKit>;

/**
 * The job store helpers and the dead-letter steps of the first tenant: bury, replay, discard, the
 * record and state of a job, the `commands` lane, a job killed by three lost leases, and a FIFO
 * job of the key `k`.
 */
export function jobDeadLetterKit(subject: JobDeadLetterSubject) {
  const wait = conformanceWait(subject);
  const now = (): Temporal.Instant => subject.clock?.now() ?? Temporal.Now.instant();
  const helpers = jobStoreHelpers(subject);
  const { take, enqueue, only } = helpers;
  const bury = (spec: StoredJobSpec = storedJob(), error = buriedError) =>
    subject.run(tenantA, (unit) => unit.jobs.bury(spec, error));
  const replay = (id: string) => subject.run(tenantA, (unit) => unit.jobs.replay(id));
  const discard = (id: string, error = failure('discarded')) =>
    subject.run(tenantA, (unit) => unit.jobs.discard(id, error));
  const recordOf = async (id: string): Promise<JobRecord> => {
    const [record] = await subject.read(tenantA, (unit) => unit.jobs.inspect({ id, limit: 1 }));
    if (record === undefined) throw new Error(`no record of job ${id}`);
    return record;
  };
  const stateOf = async (id: string) => (await recordOf(id)).kept?.state;
  const laneOf = async () => {
    const lanes = await subject.read(tenantA, (unit) => unit.jobs.lanes({ limit: 10 }));
    return lanes.find((lane) => lane.queue === 'commands');
  };
  /** Three lost leases make a dead letter that has run three attempts. */
  const killed = async (spec: StoredJobSpec): Promise<string> => {
    const [id] = await enqueue([spec]);
    if (id === undefined) throw new Error('no id');
    for (const worker of ['w1', 'w2', 'w3']) {
      only(await take(worker, { leaseMs: 1 }));
      await wait(25);
    }
    expect(await take('w4')).toEqual([]);
    expect(await stateOf(id)).toBe('dead');
    return id;
  };
  const fifo = (n: number, over: Partial<StoredJobSpec> = {}) =>
    storedJob({
      run: { action: 'a', input: n },
      key: { value: 'k', onConflict: 'append' },
      ordering: 'fifo-per-key',
      ...over,
    });
  return {
    ...helpers,
    wait,
    now,
    failure,
    buriedError,
    bury,
    replay,
    discard,
    recordOf,
    stateOf,
    laneOf,
    killed,
    fifo,
  };
}
