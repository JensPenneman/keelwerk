import type { JobId } from '@keelwerk/core';
import { isJobId } from '@keelwerk/core';
import { encodeInstant } from './encode-instant.ts';
import { jobUnitScopeId } from './job-unit-scope-id.ts';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import { runSql } from './run-sql.ts';
import type { SqlCommitBuffer } from './sql-commit-buffer.ts';
import { sqlJobKeyLock } from './sql-job-key-lock.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/**
 * Puts the dead job `id` of the unit's reach back to work (9.5.4): `available` now, or `waiting`
 * while another job of its FIFO key that is not dead is kept in its lane. The key's lock is taken
 * before the follower is read, as an enqueue takes it, and the update writes only where the state
 * is still `dead`. An `available` replay counts in its lane and readies its queue; the job's
 * history row is removed. False when there is no such dead job.
 */
export async function sqlJobReplay(
  ctx: SqlUnitContext,
  buffer: SqlCommitBuffer,
  id: JobId,
): Promise<boolean> {
  ctx.writable();
  if (!isJobId(id)) return false;
  const root = quoteIdentifier(ctx.namespace.root);
  const scopeId = jobUnitScopeId(ctx);
  const [dead] = await runSql(ctx.db, {
    sql: `select scope_id::text as scope_id, lane_id::text as lane_id, queue, ordering, key from ${root}.kw_jobs
where id = $1::bigint and state = 'dead' and ($2::uuid is null or scope_id = $2::uuid)`,
    parameters: [id, scopeId],
  });
  if (dead === undefined) return false;
  const laneId = String(dead.lane_id);
  let follower = false;
  if (dead.ordering === 'fifo-per-key' && dead.key !== null) {
    await sqlJobKeyLock(ctx, laneId, String(dead.key));
    const [ahead] = await runSql(ctx.db, {
      sql: `select 1 as ahead from ${root}.kw_jobs where scope_id = $3::uuid and lane_id = $1::bigint and key = $2 and state <> 'dead' limit 1`,
      parameters: [laneId, String(dead.key), String(dead.scope_id)],
    });
    follower = ahead !== undefined;
  }
  const state = follower ? 'waiting' : 'available';
  const [replayed] = await runSql(ctx.db, {
    sql: `update ${root}.kw_jobs set state = $2, run_at = $3::timestamptz, attempt = 0, lost_leases = 0,
  worker = null, lease_until = null, started_at = null
where id = $1::bigint and state = 'dead' and ($4::uuid is null or scope_id = $4::uuid)
returning scope_id::text as scope_id`,
    parameters: [id, state, encodeInstant(ctx.clock.now()), scopeId],
  });
  if (replayed === undefined) return false;
  await runSql(ctx.db, {
    sql: `delete from ${root}.kw_job_history where scope_id = $1::uuid and job_id = $2::bigint`,
    parameters: [String(replayed.scope_id), id],
  });
  if (state === 'available') {
    buffer.moveLane(laneId, 1);
    buffer.ready(String(dead.queue));
  }
  return true;
}
