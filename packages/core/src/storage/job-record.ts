import type { WireError } from '../errors/wire-error.ts';
import type { PrincipalRef } from '../principals/principal-ref.ts';
import type { JobId } from './job-id.ts';
import type { ReactionLineage } from './reaction-lineage.ts';
import type { Scope } from './scope.ts';

/** A job as the operator reads it (21.9): what the queue keeps and what its history says; never its input. */
export interface JobRecord {
  readonly id: JobId;
  readonly scopeId: string;
  readonly queue: string;
  readonly kind: 'action' | 'effect';
  /** The kw_jobs row; null once the job finished (only an `id` read answers such a record). */
  readonly kept: KeptJob | null;
  /** The kw_job_history row: a finished job, or a dead letter (outcome `dead`) while its row is kept; null when there is none or retention purged it. */
  readonly finished: JobFinish | null;
}

/** The kw_jobs row of a job that is still kept, without the input of its action. */
export interface KeptJob {
  readonly scope: Scope;
  readonly state: 'scheduled' | 'available' | 'waiting' | 'running' | 'dead';
  /** `JobRun` without the action's input. */
  readonly run:
    | { readonly action: string; readonly commandId?: string }
    | { readonly executor: string; readonly effect: string }
    | { readonly effectDeadline: string };
  readonly principal: PrincipalRef;
  /** Without the actor. */
  readonly causation: {
    readonly eventId?: string;
    readonly commandId?: string;
    readonly lineage?: ReactionLineage;
  };
  readonly build: { readonly id: string; readonly revision: number };
  readonly key: string | null;
  readonly ordering: 'none' | 'fifo-per-key';
  readonly runAt: Temporal.Instant;
  readonly createdAt: Temporal.Instant;
  readonly startedAt: Temporal.Instant | null;
  /** Attempts started so far. */
  readonly attempt: number;
  readonly worker: string | null;
  readonly leaseUntil: Temporal.Instant | null;
  readonly lostLeases: number;
  readonly deadLetter: string | null;
  /** `running` is taken less done. */
  readonly lane: {
    readonly id: string;
    readonly capabilities: readonly string[];
    readonly priority: 'high' | 'normal' | 'low';
    readonly cap: number;
    readonly running: number;
  };
  /** Its kw_job_groups row; null without a group or without a row. */
  readonly group: {
    readonly id: string;
    readonly concurrency: number | null;
    readonly running: number;
    readonly blockedUntil: Temporal.Instant | null;
  } | null;
}

/** The kw_job_history row of a job. */
export interface JobFinish {
  readonly outcome: 'succeeded' | 'failed' | 'dead' | 'cancelled';
  readonly attempts: number;
  readonly startedAt: Temporal.Instant | null;
  readonly finishedAt: Temporal.Instant;
  readonly error: WireError | null;
}
