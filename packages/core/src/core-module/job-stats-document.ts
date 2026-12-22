import type { WorkClassStats } from '../storage/work-class-stats.ts';

/** What `core.jobStats` answers: the statistics per queue and capability set of every namespace. */
export interface JobStatsDocument {
  readonly items: readonly (Omit<WorkClassStats, 'nextDueAt'> & {
    readonly namespace: string;
    readonly nextDueAt: string | null;
  })[];
}
