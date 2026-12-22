import type { JobSpec } from '../jobs/job-spec.ts';
import { laneLimitsOf } from '../quotas/lane-limits-of.ts';
import type { QuotaView } from '../quotas/quota-view.ts';
import type { StoredJobSpec } from '../storage/stored-job-spec.ts';

/** The stored form of `job` as the kernel queue enqueues it: its kind, the lane limits of its scope (`laneLimitsOf`) and `createdAt`. */
export function storedJobSpecOf(
  job: JobSpec,
  limits: QuotaView | undefined,
  now: Temporal.Instant,
): StoredJobSpec {
  return {
    ...job,
    kind: 'action' in job.run ? 'action' : 'effect',
    ...laneLimitsOf(limits, job.scope, job.queue),
    createdAt: now,
  };
}
