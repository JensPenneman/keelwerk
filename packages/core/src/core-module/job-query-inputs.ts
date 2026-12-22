/** The input of `core.jobStats`: the queue, the namespace or the backend (with its tenants); all when absent. */
export type JobStatsInput = {
  readonly queue?: string | undefined;
  readonly namespace?: string | undefined;
  readonly backendId?: string | undefined;
};

/** The input of `core.jobLanes` (limit default 20, at most 1000). */
export type JobLanesInput = {
  readonly queue?: string | undefined;
  readonly namespace?: string | undefined;
  readonly limit?: number | undefined;
};

/** The input of `core.jobList` (state default `dead`, limit default 100, at most 1000). */
export type JobListInput = {
  readonly queue?: string | undefined;
  readonly namespace?: string | undefined;
  readonly state?: 'scheduled' | 'available' | 'waiting' | 'running' | 'dead' | undefined;
  readonly limit?: number | undefined;
};
