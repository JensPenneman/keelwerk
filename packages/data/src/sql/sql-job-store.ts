import type { JobGroup, JobId, JobStore, StoredJobSpec } from '@keelwerk/core';
import { provisionJobGroup } from './provision-job-group.ts';
import type { SqlCommitBuffer } from './sql-commit-buffer.ts';
import { sqlGuard } from './sql-guard.ts';
import { sqlJobCancel } from './sql-job-cancel.ts';
import { sqlJobComplete } from './sql-job-complete.ts';
import { sqlJobDiscard } from './sql-job-discard.ts';
import { sqlJobEnqueue } from './sql-job-enqueue.ts';
import { sqlJobHeartbeat } from './sql-job-heartbeat.ts';
import { sqlJobInspect } from './sql-job-inspect.ts';
import { sqlJobKept } from './sql-job-kept.ts';
import { sqlJobKeyed } from './sql-job-keyed.ts';
import { sqlJobLanes } from './sql-job-lanes.ts';
import { sqlJobPromote } from './sql-job-promote.ts';
import { sqlJobPurge } from './sql-job-purge.ts';
import { sqlJobPurgeHistory } from './sql-job-purge-history.ts';
import { sqlJobQueued } from './sql-job-queued.ts';
import { sqlJobReleaseAttempts } from './sql-job-release-attempts.ts';
import { sqlJobReplay } from './sql-job-replay.ts';
import { sqlJobStats } from './sql-job-stats.ts';
import { sqlJobTake } from './sql-job-take.ts';
import { sqlScheduleStore } from './sql-schedule-store.ts';
import type { SqlUnitContext } from './sql-unit-context.ts';

/** The job store of a unit (14.3.9), plus the provisioning of namespace groups. */
export interface SqlJobStore
  extends Pick<
    JobStore,
    | 'bury'
    | 'cancel'
    | 'complete'
    | 'discard'
    | 'enqueue'
    | 'heartbeat'
    | 'inspect'
    | 'keptForPrincipals'
    | 'keyed'
    | 'lanes'
    | 'promote'
    | 'purgeForPrincipals'
    | 'purgeHistory'
    | 'queued'
    | 'readied'
    | 'release'
    | 'replay'
    | 'schedules'
    | 'stats'
    | 'take'
  > {
  /**
   * Creates or re-limits a job group that spans the namespace's scopes; only a namespace-scope unit
   * may call it, any other fails with `internal`. Tenant enqueues only read such a group.
   */
  provisionGroup(group: JobGroup): Promise<void>;
}

/**
 * The job store on the PostgreSQL dialect (9.5.2 to 9.5.4, 14.3.9). Promotion, the fair take,
 * heartbeats, completion and statistics live in `sqlJobPromote`, `sqlJobTake`, `sqlJobHeartbeat`,
 * `sqlJobComplete` and `sqlJobStats`; a completion gives its counters back at the end of its unit,
 * before the commit tail. Enqueue and cancel run in the unit of the cause. Enqueue upserts the lane (scope, queue, capability set, priority) and its two counter rows, applies the
 * key policy to a pending job of the same key and lane (`keep`, `replace`, `coalesce`; `append` looks nothing up), keeps the
 * group's counter row, and inserts the job: `available` when due, `scheduled` when its time has
 * not come, `waiting` behind an earlier job of the same key when the queue orders by key. A job
 * that becomes available moves its lane's `enqueued` counter at the commit tail (`runCommitTail`),
 * beside the scope's position counter; a job with a queued cap has the queue's queued jobs (section 9.5.5) counted
 * there against it. Concurrent units that enqueue under one key serialise on a
 * transaction-scoped advisory lock of lane and key, so the policy sees every earlier decision. The
 * units that end the key's head or remove its jobs (a completion, a purge, a replace, a cancel by
 * key) take the same lock, and a take that ends a dead head tries it, so a job appended under a key
 * is never left `waiting` without a head. A purge, a cancel by key and a completion take it before
 * their row; a take leaves a head whose lock is held to a later take.
 * A job's unit is its scope's: no unit spans two scopes (14.3.6).
 */
export function sqlJobStore(ctx: SqlUnitContext, buffer: SqlCommitBuffer): SqlJobStore {
  return {
    provisionGroup: async (group) =>
      sqlGuard(async () => {
        await provisionJobGroup(ctx, group);
        buffer.readyAnywhere();
      }),
    readied: () => buffer.readied(),
    enqueue: async (spec: StoredJobSpec): Promise<JobId> => sqlJobEnqueue(ctx, buffer, spec),
    bury: async (job, error) => sqlJobEnqueue(ctx, buffer, job, error),
    replay: async (id) => sqlGuard(async () => sqlJobReplay(ctx, buffer, id)),
    discard: async (id, error) => sqlGuard(async () => sqlJobDiscard(ctx, id, error)),

    promote: async (queue, limit) => {
      ctx.writable();
      return sqlGuard(async () => sqlJobPromote(ctx, buffer, queue, limit));
    },
    take: async (queue, worker, request) => {
      ctx.writable();
      return sqlGuard(async () => sqlJobTake(ctx, buffer, queue, worker, request));
    },
    release: async (attempts, worker) => {
      ctx.writable();
      return sqlGuard(async () => sqlJobReleaseAttempts(ctx, buffer, attempts, worker));
    },
    heartbeat: async (attempts, worker, leaseMs) => {
      ctx.writable();
      return sqlGuard(async () => sqlJobHeartbeat(ctx, attempts, worker, leaseMs));
    },
    complete: async (attempt, worker, outcome) => {
      ctx.writable();
      return sqlGuard(async () => sqlJobComplete(ctx, buffer, attempt, worker, outcome));
    },
    stats: async (queue, scopeIds) => sqlGuard(async () => sqlJobStats(ctx, queue, scopeIds)),
    inspect: async (query) => sqlGuard(async () => sqlJobInspect(ctx, query)),
    lanes: async (query) => sqlGuard(async () => sqlJobLanes(ctx, query)),
    queued: async (queue, limit) => sqlGuard(async () => sqlJobQueued(ctx, queue, limit)),
    keyed: async (queue, key) => sqlGuard(async () => sqlJobKeyed(ctx, queue, key)),
    schedules: () => sqlScheduleStore(ctx),
    purgeHistory: (before, limit) => sqlJobPurgeHistory(ctx, before, limit),
    purgeForPrincipals: async (principalIds, queues) => {
      ctx.writable();
      if (principalIds.length === 0 || queues.length === 0) return [];
      const purged = await sqlGuard(async () => sqlJobPurge(ctx, buffer, principalIds, queues));
      return purged.map(({ queue, run }) => ({ queue, run }));
    },

    cancel: async (queue, key) => {
      ctx.writable();
      const cancelled = await sqlGuard(async () => sqlJobCancel(ctx, buffer, { queue, key }));
      return cancelled.length;
    },
    keptForPrincipals: async (principalIds, queues) =>
      sqlGuard(async () => sqlJobKept(ctx, principalIds, queues)),
  };
}
