import type { StoredJob } from '../storage/stored-job.ts';
import { lostLeaseWireError } from './lost-lease-wire-error.ts';
import type { RunJobContext } from './run-job.ts';
import { settleJobAttempt } from './settle-job-attempt.ts';

/**
 * Ends a job whose leases were lost too often (`StoredJob.leasesExhausted`, 9.5.4) without running
 * it again: a dead letter with the error of a lost lease (`settleJobAttempt`). A dead job keeps its
 * receipt `accepted` until a discard fails it (9.5.4); a receipt stored `failed` by an earlier
 * rule stays as it is. The store never ends such a job for lost leases, so the taker's unit is the
 * only end it gets. A unit that fails leaves the attempt to its lease, and the next take after the
 * lease hands the job out again: the job stays takeable until this unit commits.
 */
export function settleExhaustedJob(
  context: Pick<RunJobContext, 'source' | 'worker' | 'writer' | 'clock'>,
  stored: StoredJob,
): Promise<void> {
  return settleJobAttempt(context, stored, { kind: 'dead', error: lostLeaseWireError });
}
