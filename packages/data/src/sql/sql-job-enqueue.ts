import type { JobId, Scope, StorageScope, StoredJobSpec, WireError } from '@keelwerk/core';
import { checkLaneMembers, errors, jobPositionOf, reactionQueue } from '@keelwerk/core';
import { decodeInstant } from './decode-instant.ts';
import { encodeInstant } from './encode-instant.ts';
import { jobCapabilitySet } from './job-capability-set.ts';
import { jobPriority } from './job-priority.ts';
import { insertDeadHistoryStatement } from './postgres/insert-dead-history-statement.ts';
import { queuedJobStates } from './postgres/queued-job-states.ts';
import { quoteIdentifier } from './postgres/quote-identifier.ts';
import { runSql } from './run-sql.ts';
import { scopeForbidden } from './scope-forbidden.ts';
import type { SqlCommitBuffer } from './sql-commit-buffer.ts';
import { sqlGuard } from './sql-guard.ts';
import { sqlJobCancel } from './sql-job-cancel.ts';
import { sqlJobGroup } from './sql-job-group.ts';
import { sqlJobKeyLock } from './sql-job-key-lock.ts';
import { sqlJobLane } from './sql-job-lane.ts';
import { sqlJobRelease } from './sql-job-release.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

function sameScope(unit: StorageScope, job: Scope): boolean {
  switch (unit.level) {
    case 'tenant':
      return (
        job.level === 'tenant' && job.tenantId === unit.tenantId && job.backendId === unit.backendId
      );
    case 'backend':
      return job.level === 'backend' && job.backendId === unit.backendId;
    case 'deployment':
      return job.level === 'deployment';
    case 'namespace':
      return false;
  }
}

/**
 * Inserts a job in the unit of its cause (9.5.2): the lane, the key lock, the key policy, the group,
 * the follower check and the insert, in that order (see `sqlJobStore` for what each does). A `buried`
 * job (the error it died of) is kept as a dead letter instead: no key lock, no key policy, no
 * follower, no queued cap, no lane count of its own, and a `dead` history row.
 */
export async function sqlJobEnqueue(
  ctx: SqlUnitContext,
  buffer: SqlCommitBuffer,
  spec: StoredJobSpec,
  buried?: WireError,
): Promise<JobId> {
  const root = quoteIdentifier(ctx.namespace.root);
  ctx.writable();
  checkLaneMembers(spec);
  const scopeId = ctx.scopeId();
  if (!sameScope(ctx.scope, spec.scope)) {
    throw scopeForbidden('a job is enqueued in a unit of its own scope', {
      unit: ctx.scope.level,
      job: spec.scope.level,
    });
  }
  if (spec.group?.scope === 'deployment') {
    throw errors.unsupported('deployment-wide job groups arrive in M2');
  }
  return sqlGuard(async () => {
    const now = ctx.clock.now();
    const lane = await sqlJobLane(ctx, buffer, {
      queue: spec.queue,
      capabilitySet: jobCapabilitySet(spec.capability),
      priority: jobPriority(spec.priority),
      cap: spec.laneCap,
      ...(spec.laneWeight === undefined ? {} : { weight: spec.laneWeight }),
    });
    const laneId = lane.id;
    // A new cap or weight can make waiting jobs of the lane takeable, whatever this job's own
    // time, and a taker that met the lane's held row skipped the lane (see `sqlJobLane`).
    if (lane.written) buffer.ready(spec.queue);
    const runAt = spec.runAt ?? now;
    const due = Temporal.Instant.compare(runAt, now) <= 0;
    const key = spec.key;
    if (key !== undefined && buried === undefined) {
      await sqlJobKeyLock(ctx, laneId, key.value);
      // `append` looks nothing up: the job joins the key's FIFO below.
      const [found] =
        key.onConflict === 'append'
          ? []
          : await runSql(ctx.db, {
              sql: `select id::text as id, state, run_at, ordering, input->'input'->>'position' as position from ${root}.kw_jobs
where scope_id = $3::uuid and lane_id = $1::bigint and key = $2 and state in ${queuedJobStates}
order by id limit 1 for update`,
              parameters: [laneId, key.value, scopeId],
            });
      if (found !== undefined) {
        const foundId = String(found.id);
        if (key.onConflict === 'keep') return foundId;
        if (key.onConflict === 'coalesce') {
          const foundAt = decodeInstant(found.run_at);
          const earliest = Temporal.Instant.compare(runAt, foundAt) < 0 ? runAt : foundAt;
          const becomesDue =
            found.state === 'scheduled' && Temporal.Instant.compare(earliest, now) <= 0;
          await runSql(ctx.db, {
            sql: `update ${root}.kw_jobs set run_at = $2::timestamptz, state = case when $3::boolean then 'available' else state end
where id = $1::bigint and scope_id = $4::uuid`,
            parameters: [foundId, encodeInstant(earliest), String(becomesDue), scopeId],
          });
          if (becomesDue) {
            buffer.moveLane(laneId, 1);
            buffer.ready(spec.queue);
          }
          return foundId;
        }
        // Only a reaction job's input holds a position of the log: a module's own input is no order.
        if (spec.queue === reactionQueue) {
          const pendingAt = jobPositionOf({ position: found.position });
          const newAt = jobPositionOf('input' in spec.run ? spec.run.input : undefined);
          if (pendingAt !== undefined && newAt !== undefined && pendingAt >= newAt) {
            return foundId;
          }
        }
        await sqlJobCancel(ctx, buffer, { ids: [foundId] });
        if (found.state !== 'waiting' && found.ordering === 'fifo-per-key') {
          await sqlJobRelease(ctx, buffer, spec.queue, laneId, key.value);
        }
      }
    }
    let groupKey: string | null = null;
    if (spec.group !== undefined) {
      const group = await sqlJobGroup(ctx, spec.group);
      groupKey = group.key;
      // New limits can free jobs of the group waiting in any queue.
      if (group.changed) buffer.readyAnywhere();
    }
    let follower = false;
    if (buried === undefined && spec.ordering === 'fifo-per-key' && key !== undefined) {
      const [ahead] = await runSql(ctx.db, {
        sql: `select 1 as ahead from ${root}.kw_jobs where scope_id = $3::uuid and lane_id = $1::bigint and key = $2 and state <> 'dead' limit 1`,
        parameters: [laneId, key.value, scopeId],
      });
      follower = ahead !== undefined;
    }
    const state = buried ? 'dead' : follower ? 'waiting' : due ? 'available' : 'scheduled';
    const [inserted] = await runSql(ctx.db, {
      sql: `insert into ${root}.kw_jobs (scope_id, scope, lane_id, queue, kind, state, run_at, principal, causation,
  build_id, revision, api_version, ordering, group_id, group_spec, key, cost, retry, heartbeat_seconds,
  expire_in_seconds, dead_letter, input, created_at)
values ($1::uuid, $23::jsonb, $2::bigint, $3, $4, $5, $6::timestamptz, $7::jsonb, $8::jsonb, $9, $10::integer, $11, $12,
  $13, $14::jsonb, $15, $16::integer, $17::jsonb, $18::integer, $19::integer, $20, $21::jsonb, $22::timestamptz)
returning id::text as id`,
      parameters: [
        scopeId,
        laneId,
        spec.queue,
        spec.kind,
        state,
        encodeInstant(runAt),
        JSON.stringify(spec.principal),
        JSON.stringify(spec.causation),
        spec.build.id,
        String(spec.build.revision),
        spec.apiVersion ?? null,
        spec.ordering ?? 'none',
        groupKey,
        spec.group === undefined ? null : JSON.stringify(spec.group),
        key?.value ?? null,
        String(spec.cost ?? 1),
        spec.retry === undefined ? null : JSON.stringify(spec.retry),
        String(spec.heartbeatSeconds ?? 10),
        spec.expireInSeconds === undefined ? null : String(spec.expireInSeconds),
        spec.deadLetter ?? null,
        JSON.stringify(spec.run),
        encodeInstant(spec.createdAt),
        JSON.stringify(spec.scope),
      ],
    });
    if (inserted === undefined) throw errors.internal('the job insert answered nothing');
    if (buried !== undefined) {
      await runSql(
        ctx.db,
        insertDeadHistoryStatement({
          root: ctx.namespace.root,
          scopeId,
          jobId: String(inserted.id),
          queue: spec.queue,
          kind: spec.kind,
          now: encodeInstant(now),
          error: buried,
        }),
      );
      return String(inserted.id);
    }
    // The commit tail counts the queue's queued jobs (section 9.5.5) against the cap, whatever state this one entered.
    if (spec.queuedCap !== undefined) buffer.capQueue(spec.queue, spec.queuedCap);
    if (state === 'available') {
      buffer.moveLane(laneId, 1);
      buffer.ready(spec.queue);
    }
    return String(inserted.id);
  });
}
