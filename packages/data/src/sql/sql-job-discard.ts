import type { JobId, WireError } from '@keelwerk/core';
import { isJobId } from '@keelwerk/core';
import { jobUnitScopeId } from './job-unit-scope-id.ts';
import { discardJobStatement } from './postgres/discard-job-statement.ts';
import { runSql } from './run-sql.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/**
 * Removes the dead job `id` of the unit's reach (9.5.4) in one statement that writes only where the
 * state is `dead`; false when there is none. Death gave back the lane count and the key, so nothing
 * else moves.
 */
export async function sqlJobDiscard(
  ctx: SqlUnitContext,
  id: JobId,
  error: WireError,
): Promise<boolean> {
  ctx.writable();
  if (!isJobId(id)) return false;
  const rows = await runSql(
    ctx.db,
    discardJobStatement({
      root: ctx.namespace.root,
      jobId: id,
      now: ctx.clock.now(),
      error,
      scopeId: jobUnitScopeId(ctx),
    }),
  );
  return rows.length > 0;
}
