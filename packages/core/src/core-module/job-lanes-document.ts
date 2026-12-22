import type { JobLane } from '../storage/job-lane.ts';

/** What `core.jobLanes` answers: the busiest lanes of every namespace, at most `limit`; `truncated` when more exist. */
export interface JobLanesDocument {
  readonly items: readonly (Omit<JobLane, 'oldestDueAt'> & {
    readonly namespace: string;
    readonly oldestDueAt: string | null;
  })[];
  readonly truncated: boolean;
}
