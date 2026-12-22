import type { JobLane, JobStore } from '@keelwerk/core';
import { checkInspectQuery } from './check-inspect-query.ts';
import { decodeInstant } from './decode-instant.ts';
import { encodeInstant } from './encode-instant.ts';
import { jobCapabilities } from './job-capabilities.ts';
import { jobPriorityName } from './job-priority-name.ts';
import { jobUnitScopeId } from './job-unit-scope-id.ts';
import { queuedJobStates } from './postgres/queued-job-states.ts';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import { runSql } from './run-sql.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/**
 * `JobStore.lanes` over `kw_job_lanes` with the done count and the lane's jobs: running is `taken`
 * less `done`; due, queued and dead jobs and the oldest due time come from one grouped scan. Busiest
 * first: due, then running, then queued, all descending, then the lane id.
 */
export async function sqlJobLanes(
  ctx: SqlUnitContext,
  query: Parameters<JobStore['lanes']>[0],
): Promise<readonly JobLane[]> {
  checkInspectQuery(query);
  const root = quoteIdentifier(ctx.namespace.root);
  const rows = await runSql(ctx.db, {
    sql: `select l.id::text as id, l.scope_id::text as scope_id, l.queue, l.capability_set, l.priority, l.cap, l.weight,
  (l.taken - d.value) as running_n,
  count(j.id) filter (where j.state = 'available' and j.run_at <= $3::timestamptz) as due_n,
  count(j.id) filter (where j.state in ${queuedJobStates}) as queued_n,
  count(j.id) filter (where j.state = 'dead') as dead_n,
  min(j.run_at) filter (where j.state = 'available' and j.run_at <= $3::timestamptz) as oldest_due
from ${root}.kw_job_lanes l
join ${root}.kw_job_lane_counts d on d.lane_id = l.id and d.kind = 'done'
left join ${root}.kw_jobs j on j.lane_id = l.id
where ($1::text is null or l.queue = $1::text) and ($2::uuid is null or l.scope_id = $2::uuid)
group by l.id, d.value
order by due_n desc, running_n desc, queued_n desc, l.id
limit $4::integer`,
    parameters: [
      query.queue ?? null,
      jobUnitScopeId(ctx),
      encodeInstant(ctx.clock.now()),
      String(query.limit),
    ],
  });
  return rows.map((row) => ({
    id: String(row.id),
    scopeId: String(row.scope_id),
    queue: String(row.queue),
    capabilities: jobCapabilities(String(row.capability_set)),
    priority: jobPriorityName(Number(row.priority)),
    cap: Number(row.cap),
    weight: Number(row.weight),
    running: Number(row.running_n),
    due: Number(row.due_n),
    queued: Number(row.queued_n),
    dead: Number(row.dead_n),
    oldestDueAt: row.oldest_due === null ? null : decodeInstant(row.oldest_due),
  }));
}
