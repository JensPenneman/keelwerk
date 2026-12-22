import type { JobRecordDocument } from '../core-module/job-record-document.ts';
import { splitTimerKey } from '../effects/split-timer-key.ts';
import { timerQueue } from '../effects/timer-queue.ts';
import type { JobRecord } from '../storage/job-record.ts';

/**
 * The document of a kept job in `namespace`: never its input, its principal or the actor of its
 * cause. A row of the timers queue shows the module and the timer's own key when
 * `splitTimerKey` answers; any other row, a commands row whose key holds a colon included, shows
 * its stored key raw. Null for a record the queue no longer keeps.
 */
export function jobRecordDocumentOf(
  record: JobRecord,
  namespace: string,
): JobRecordDocument | null {
  const { kept } = record;
  if (kept === null) return null;
  const timer =
    record.queue === timerQueue && kept.key !== null
      ? splitTimerKey(kept.key, { kind: record.kind, principalId: kept.principal.principalId })
      : undefined;
  const { run } = kept;
  return {
    id: record.id,
    namespace,
    queue: record.queue,
    state: kept.state,
    kind: record.kind,
    runs: 'action' in run ? run.action : 'executor' in run ? run.executor : 'core.deadline',
    effectId: 'executor' in run ? run.effect : 'effectDeadline' in run ? run.effectDeadline : null,
    module: timer?.module ?? null,
    key: timer?.key ?? kept.key,
    attempt: kept.attempt,
    runAt: kept.runAt.toString(),
    createdAt: kept.createdAt.toString(),
    worker: kept.worker,
    leaseUntil: kept.leaseUntil?.toString() ?? null,
    revision: kept.build.revision,
    capabilities: kept.lane.capabilities,
    priority: kept.lane.priority,
    group: kept.group?.id ?? null,
    deadLetter: kept.deadLetter,
    scope: kept.scope,
    lineage: kept.causation.lineage ?? null,
    error: record.finished?.error ?? null,
  };
}
