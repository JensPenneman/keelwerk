import type { PurgedJob } from '@keelwerk/core';
import { erasureAction } from '@keelwerk/core';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import { runSql } from './run-sql.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/**
 * `JobStore.keptForPrincipals` on the PostgreSQL dialect: what the action jobs of `queues` in the
 * unit's scope whose stored principal reference has an id among `principalIds` run, in every state,
 * an erasure's own job excepted, lowest id first. A statement of its own after the purge's delete,
 * so under read committed it sees a take that committed while the delete ran: the delete skipped
 * that job as running.
 */
export async function sqlJobKept(
  ctx: SqlUnitContext,
  principalIds: readonly string[],
  queues: readonly string[],
): Promise<readonly PurgedJob[]> {
  const root = quoteIdentifier(ctx.namespace.root);
  const rows = await runSql(ctx.db, {
    sql: `select queue, input from ${root}.kw_jobs where scope_id = $1::uuid and kind = 'action'
  and queue = any ($3::text[]) and principal->>'principalId' = any ($2::text[])
  and input->>'action' is distinct from $4::text
order by id`,
    parameters: [ctx.scopeId(), principalIds, queues, erasureAction],
  });
  return rows.map(
    (row): PurgedJob => ({
      queue: String(row.queue),
      run: (typeof row.input === 'string' ? JSON.parse(row.input) : row.input) as PurgedJob['run'],
    }),
  );
}
