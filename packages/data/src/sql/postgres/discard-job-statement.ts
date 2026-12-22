import type { WireError } from '@keelwerk/core';
import { encodeInstant } from '../encode-instant.ts';
import type { PostgresStatement } from './begin-unit-statements.ts';
import { quoteIdentifier } from './quote-identifier.ts';

/** What a discard needs: the job, the unit's clock and the error to record when the history row is gone. */
export interface DiscardJobInput {
  readonly root: string;
  readonly jobId: string;
  readonly now: Temporal.Instant;
  readonly error: WireError;
  /** The unit's scope id; a namespace-scope unit passes null and reaches every scope. */
  readonly scopeId: string | null;
}

/**
 * The discard of a dead job (9.5.4): deletes the row only where its state is `dead` and answers its
 * id, or nothing. The job's `dead` history row stays; when retention removed it, one is written
 * with the error (`on conflict do nothing` keeps the row that is there).
 */
export function discardJobStatement(input: DiscardJobInput): PostgresStatement {
  const root = quoteIdentifier(input.root);
  return {
    sql: `with gone as (
  delete from ${root}.kw_jobs where id = $1::bigint and state = 'dead' and ($2::uuid is null or scope_id = $2::uuid)
  returning scope_id, id, queue, kind, attempt, started_at
), history as (
  insert into ${root}.kw_job_history (scope_id, job_id, queue, kind, outcome, attempts, started_at, finished_at, error)
  select scope_id, id, queue, kind, 'dead', attempt, started_at, $3::timestamptz, $4::jsonb from gone
  on conflict (scope_id, job_id) do nothing
)
select id::text as id from gone`,
    parameters: [input.jobId, input.scopeId, encodeInstant(input.now), JSON.stringify(input.error)],
  };
}
