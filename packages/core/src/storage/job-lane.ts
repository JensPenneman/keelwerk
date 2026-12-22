/** One kw_job_lanes row with its load (21.9: the busiest lanes). */
export interface JobLane {
  readonly id: string;
  readonly scopeId: string;
  readonly queue: string;
  readonly capabilities: readonly string[];
  readonly priority: 'high' | 'normal' | 'low';
  readonly cap: number;
  readonly weight: number;
  readonly running: number;
  /** Available and due now. */
  readonly due: number;
  /** Scheduled, available and waiting. */
  readonly queued: number;
  readonly dead: number;
  readonly oldestDueAt: Temporal.Instant | null;
}
