import type { JobRecord, JobStore, KeptJob, Scope, WireError } from '@keelwerk/core';
import { checkInspectQuery } from './check-inspect-query.ts';
import { decodeInstant } from './decode-instant.ts';
import { jobCapabilities } from './job-capabilities.ts';
import { jobPriorityName } from './job-priority-name.ts';
import { jobUnitScopeId } from './job-unit-scope-id.ts';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import type { SqlRow } from './run-sql.ts';
import { runSql } from './run-sql.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/** A `jsonb` value as the driver returns it: parsed, or still text. */
function jsonOf(value: unknown): unknown {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

function instantOf(value: unknown): Temporal.Instant | null {
  return value === null || value === undefined ? null : decodeInstant(value);
}

/** The history columns of a row, aliased `h_*`, as the record's finish; null for a job without a history row. */
function finishOf(row: SqlRow): JobRecord['finished'] {
  if (row.h_outcome === null || row.h_outcome === undefined) return null;
  return {
    outcome: String(row.h_outcome) as NonNullable<JobRecord['finished']>['outcome'],
    attempts: Number(row.h_attempts),
    startedAt: instantOf(row.h_started_at),
    finishedAt: decodeInstant(row.h_finished_at),
    error: row.h_error === null ? null : (jsonOf(row.h_error) as WireError),
  };
}

function keptOf(row: SqlRow): KeptJob {
  return {
    scope: jsonOf(row.scope) as Scope,
    state: String(row.state) as KeptJob['state'],
    run: jsonOf(row.run) as KeptJob['run'],
    principal: jsonOf(row.principal) as KeptJob['principal'],
    causation: jsonOf(row.causation) as KeptJob['causation'],
    build: { id: String(row.build_id), revision: Number(row.revision) },
    key: row.key === null ? null : String(row.key),
    ordering: row.ordering === 'fifo-per-key' ? 'fifo-per-key' : 'none',
    runAt: decodeInstant(row.run_at),
    createdAt: decodeInstant(row.created_at),
    startedAt: instantOf(row.started_at),
    attempt: Number(row.attempt),
    worker: row.worker === null ? null : String(row.worker),
    leaseUntil: instantOf(row.lease_until),
    lostLeases: Number(row.lost_leases),
    deadLetter: row.dead_letter === null ? null : String(row.dead_letter),
    lane: {
      id: String(row.lane_id),
      capabilities: jobCapabilities(String(row.capability_set)),
      priority: jobPriorityName(Number(row.priority)),
      cap: Number(row.cap),
      running: Number(row.lane_running),
    },
    group:
      row.group_row_id === null
        ? null
        : {
            id: String(row.group_row_id),
            concurrency: row.group_concurrency === null ? null : Number(row.group_concurrency),
            running: Number(row.group_running),
            blockedUntil: instantOf(row.group_blocked_until),
          },
  };
}

/**
 * `JobStore.inspect` over `kw_jobs` with its lane, its done count, its group row and its history row,
 * never the job's input (`input - 'input'`) or the actor of its cause. An `id` read that finds no kept
 * row reads `kw_job_history` for that id (a finished job), unless `states` asks for kept jobs only.
 */
export async function sqlJobInspect(
  ctx: SqlUnitContext,
  query: Parameters<JobStore['inspect']>[0],
): Promise<readonly JobRecord[]> {
  checkInspectQuery(query);
  const root = quoteIdentifier(ctx.namespace.root);
  const scopeId = jobUnitScopeId(ctx);
  const kept = await runSql(ctx.db, {
    sql: `select j.id::text as id, j.scope_id::text as scope_id, j.queue, j.kind, j.state, j.scope, j.principal,
  j.input - 'input' as run, j.causation - 'actor' as causation, j.build_id, j.revision, j.key, j.ordering,
  j.run_at, j.created_at, j.started_at, j.attempt, j.worker, j.lease_until, j.lost_leases, j.dead_letter,
  l.id::text as lane_id, l.capability_set, l.priority, l.cap, (l.taken - d.value) as lane_running,
  g.id as group_row_id, g.concurrency as group_concurrency, g.running as group_running, g.blocked_until as group_blocked_until,
  h.outcome as h_outcome, h.attempts as h_attempts, h.started_at as h_started_at, h.finished_at as h_finished_at, h.error as h_error
from ${root}.kw_jobs j
join ${root}.kw_job_lanes l on l.id = j.lane_id
join ${root}.kw_job_lane_counts d on d.lane_id = l.id and d.kind = 'done'
left join ${root}.kw_job_groups g on g.id = j.group_id
  and g.scope_id is not distinct from (case when j.group_spec->>'scope' = 'namespace' then null else j.scope_id end)
left join ${root}.kw_job_history h on h.scope_id = j.scope_id and h.job_id = j.id
where ($1::bigint is null or j.id = $1::bigint) and ($2::text is null or j.queue = $2::text)
  and ($3::text[] is null or j.state = any($3::text[])) and ($4::uuid is null or j.scope_id = $4::uuid)
order by j.id limit $5::integer`,
    parameters: [
      query.id ?? null,
      query.queue ?? null,
      query.states ?? null,
      scopeId,
      String(query.limit),
    ],
  });
  const records = kept.map(
    (row): JobRecord => ({
      id: String(row.id),
      scopeId: String(row.scope_id),
      queue: String(row.queue),
      kind: row.kind === 'effect' ? 'effect' : 'action',
      kept: keptOf(row),
      finished: finishOf(row),
    }),
  );
  if (query.id === undefined || records.length > 0 || query.states !== undefined) return records;
  const finished = await runSql(ctx.db, {
    sql: `select h.scope_id::text as scope_id, h.job_id::text as id, h.queue, h.kind,
  h.outcome as h_outcome, h.attempts as h_attempts, h.started_at as h_started_at, h.finished_at as h_finished_at, h.error as h_error
from ${root}.kw_job_history h
where h.job_id = $1::bigint and ($2::uuid is null or h.scope_id = $2::uuid) and ($3::text is null or h.queue = $3::text)
order by h.scope_id limit 1`,
    parameters: [query.id, scopeId, query.queue ?? null],
  });
  return finished.map(
    (row): JobRecord => ({
      id: String(row.id),
      scopeId: String(row.scope_id),
      queue: String(row.queue),
      kind: row.kind === 'effect' ? 'effect' : 'action',
      kept: null,
      finished: finishOf(row),
    }),
  );
}
