import type { WireError } from '@keelwerk/core';
import type { PostgresStatement } from './begin-unit-statements.ts';
import { quoteIdentifier } from './quote-identifier.ts';

/** What the `dead` history row of a buried job needs: the job, the unit's clock and the error. */
export interface InsertDeadHistoryInput {
  readonly root: string;
  readonly scopeId: string;
  readonly jobId: string;
  readonly queue: string;
  readonly kind: string;
  /** An ISO timestamp. */
  readonly now: string;
  readonly error: WireError;
}

/** The history row of a buried job (7.7): outcome `dead`, no attempt and no start, the error it died of. */
export function insertDeadHistoryStatement(input: InsertDeadHistoryInput): PostgresStatement {
  return {
    sql: `insert into ${quoteIdentifier(input.root)}.kw_job_history (scope_id, job_id, queue, kind, outcome, attempts, started_at, finished_at, error)
values ($1::uuid, $2::bigint, $3, $4, 'dead', 0, null, $5::timestamptz, $6::jsonb)`,
    parameters: [
      input.scopeId,
      input.jobId,
      input.queue,
      input.kind,
      input.now,
      JSON.stringify(input.error),
    ],
  };
}
