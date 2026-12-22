import type { WireError } from '../errors/wire-error.ts';
import type { JobExplanation } from '../jobs/job-explanation.ts';
import type { QueuePause } from '../jobs/queue-pause.ts';
import type { JobRecord, KeptJob } from '../storage/job-record.ts';
import { queuePaused } from './queue-paused.ts';

const purged: WireError = {
  kind: 'internal',
  code: 'core.internal',
  message: 'The history row of this dead letter was purged.',
  retryable: false,
  requestId: '',
};

type WaitingFor = Extract<JobExplanation, { readonly state: 'available' }>['waitingFor'];

function available(waitingFor: WaitingFor, detail: string): JobExplanation {
  return { state: 'available', waitingFor, detail };
}

/** Why an available job does not run, in the order the take of 9.5.3 asks; undefined when nothing holds it. */
function holdOf(
  record: JobRecord,
  kept: KeptJob,
  input: Parameters<typeof explainJob>[0],
): JobExplanation | undefined {
  const { namespaceId, pauses, workers, now } = input;
  const paused = queuePaused(pauses, record.queue, namespaceId);
  if (paused.whole) return available('paused', `the queue "${record.queue}" is paused`);
  if (paused.scopes.includes(record.scopeId)) {
    return available(
      'paused',
      `the queue "${record.queue}" is paused for the scope ${record.scopeId}`,
    );
  }
  const capabilities = kept.lane.capabilities.join(',');
  if (workers.capabilitySets !== undefined && !workers.capabilitySets.includes(capabilities)) {
    return available('capability', `no worker takes the capability set "${capabilities}"`);
  }
  if (workers.revision !== undefined && kept.build.revision > workers.revision) {
    return available(
      'revision',
      `enqueued at revision ${kept.build.revision}; the workers run up to ${workers.revision}`,
    );
  }
  if (kept.lane.running >= kept.lane.cap) {
    return available('cap', `its lane runs ${kept.lane.running} of its cap ${kept.lane.cap}`);
  }
  const { group } = kept;
  if (group?.blockedUntil != null && Temporal.Instant.compare(group.blockedUntil, now) > 0) {
    return available(
      'rate',
      `group "${group.id}" is blocked until ${group.blockedUntil.toString()}`,
    );
  }
  if (group?.concurrency != null && group.running >= group.concurrency) {
    return available('group', `group "${group.id}" runs ${group.running} of ${group.concurrency}`);
  }
  return undefined;
}

/**
 * Why a job waits (9.5.1, S-121). No record or no kept row: `gone`, with the history's outcome when
 * it is succeeded, failed or dead (cancelled has no `outcome` member in F-19: absent). Kept:
 * scheduled `dueAt = runAt`; waiting `behindKey = key`; running worker and lease; dead the history's
 * error, else a `core.internal` WireError "The history row of this dead letter was purged." (requestId '').
 * Available, first that holds: `paused` (`queuePaused` holds the whole queue or the job's scope),
 * `capability` (the lane's capability text
 * is not in `workers.capabilitySets`), `revision` (`build.revision` above `workers.revision`), `cap`
 * (lane running at least cap), `rate` (group blockedUntil after `now`), `group` (group running at
 * least concurrency), else `slot`. A `workers` member left out is not judged. `detail` is one
 * sentence naming the numbers.
 */
export function explainJob(input: {
  readonly record: JobRecord | undefined;
  readonly namespaceId: string;
  readonly pauses: readonly QueuePause[];
  readonly workers: { readonly capabilitySets?: readonly string[]; readonly revision?: number };
  readonly now: Temporal.Instant;
}): JobExplanation {
  const { record, now } = input;
  const kept = record?.kept ?? null;
  if (record === undefined || kept === null) {
    const outcome = record?.finished?.outcome;
    return outcome === undefined || outcome === 'cancelled'
      ? { state: 'gone' }
      : { state: 'gone', outcome };
  }
  switch (kept.state) {
    case 'scheduled':
      return { state: 'scheduled', dueAt: kept.runAt };
    case 'waiting':
      return { state: 'waiting', behindKey: kept.key ?? '' };
    case 'running':
      return { state: 'running', worker: kept.worker ?? '', leaseUntil: kept.leaseUntil ?? now };
    case 'dead':
      return { state: 'dead', error: record.finished?.error ?? purged };
    case 'available':
      return (
        holdOf(record, kept, input) ??
        available('slot', `due since ${kept.runAt.toString()}; it waits for a free worker slot`)
      );
  }
}
