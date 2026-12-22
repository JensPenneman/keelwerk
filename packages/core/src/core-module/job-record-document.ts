import type { WireError } from '../errors/wire-error.ts';
import type { KeptJob } from '../storage/job-record.ts';
import type { ReactionLineage } from '../storage/reaction-lineage.ts';
import type { Scope } from '../storage/scope.ts';

/** One job as the operator queries answer it (21.9): ids and metadata, never an input, a principal or an actor. */
export interface JobRecordDocument {
  readonly id: string;
  readonly namespace: string;
  readonly queue: string;
  readonly state: KeptJob['state'];
  readonly kind: 'action' | 'effect';
  /** The action ref, the executor id, or 'core.deadline'. */
  readonly runs: string;
  readonly effectId: string | null;
  /** Timers queue only, when `splitTimerKey(key, { kind, principalId })` answers: the module; else null. */
  readonly module: string | null;
  /** The timer's own key when `module` is set; else the stored key. */
  readonly key: string | null;
  readonly attempt: number;
  readonly runAt: string;
  readonly createdAt: string;
  readonly worker: string | null;
  readonly leaseUntil: string | null;
  readonly revision: number;
  readonly capabilities: readonly string[];
  readonly priority: 'high' | 'normal' | 'low';
  readonly group: string | null;
  readonly deadLetter: string | null;
  readonly scope: Scope;
  readonly lineage: ReactionLineage | null;
  readonly error: WireError | null;
}
