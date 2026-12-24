import type { ScopeMark } from '@keelwerk/core';
import type {
  HeldTenantFact,
  HookFailuresFact,
  PausedQueuesFact,
  ProcessFact,
} from './deployment-facts.ts';

/** What doctor asks of a running deployment's control store: the rows of the facts it reads through a reader. */
export interface ControlReader {
  reachable(): Promise<{ readonly reachable: boolean; readonly detail: string }>;
  processes(): Promise<readonly ProcessFact[]>;
  hookFailures(): Promise<HookFailuresFact>;
  /** The marks whose epoch is above 0: scopes a detected restore moved to a new epoch (14.7.6). */
  bumpedMarks(): Promise<readonly ScopeMark[]>;
  /** The tenants with an erasure left to run, which every process that starts now holds (14.7.6), each with the age of its oldest. */
  heldTenants(): Promise<readonly HeldTenantFact[]>;
  /** The queue pauses (S-121), at most `doctorReadBounds.pageSize`. */
  pausedQueues(): Promise<PausedQueuesFact>;
}
