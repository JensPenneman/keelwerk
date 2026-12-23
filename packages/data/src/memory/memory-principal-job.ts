import { erasureAction } from '@keelwerk/core';
import type { MemoryJob } from './memory-job.ts';

/**
 * Whether `job` is one the erasure reaches as a job of the principals `ids` (14.7.5, step 5a): an
 * action job of one of `queues` whose stored principal reference names one of `ids`, never an
 * erasure job (`core.eraseSubject`), in whatever state.
 */
export function memoryPrincipalJob(
  job: MemoryJob,
  ids: ReadonlySet<string>,
  queues: readonly string[],
): boolean {
  return (
    job.spec.kind === 'action' &&
    !('action' in job.spec.run && job.spec.run.action === erasureAction) &&
    queues.includes(job.spec.queue) &&
    ids.has(job.spec.principal.principalId)
  );
}
