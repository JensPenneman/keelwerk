import type { JobRecord, JobRun, JobStore, KeptJob } from '@keelwerk/core';
import { errors } from '@keelwerk/core';
import { checkInspectQuery } from '../sql/check-inspect-query.ts';
import { jobCapabilities } from '../sql/job-capabilities.ts';
import { jobPriorityName } from '../sql/job-priority-name.ts';
import type { MemoryHistory } from './memory-history.ts';
import type { MemoryJob } from './memory-job.ts';
import { memoryJobGroups } from './memory-job-groups.ts';
import { memoryJobScopes } from './memory-job-scopes.ts';
import type { MemoryJobTables } from './memory-job-tables.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

function runWithoutInput(run: JobRun): KeptJob['run'] {
  if ('action' in run) {
    return run.commandId === undefined
      ? { action: run.action }
      : { action: run.action, commandId: run.commandId };
  }
  return run;
}

function keptOf(ctx: MemoryUnitContext, tables: MemoryJobTables, job: MemoryJob): KeptJob {
  const lane = tables.lanes().get(job.laneKey);
  if (lane === undefined) {
    throw errors.internal(`the job ${job.id} of scope ${job.scopeId} has no lane`);
  }
  const { spec } = job;
  const group =
    spec.group === undefined
      ? undefined
      : memoryJobGroups(ctx).get(job.scopeId, spec.group.id, spec.group.scope === 'namespace');
  const { eventId, commandId, lineage } = spec.causation;
  return {
    scope: spec.scope,
    state: job.state,
    run: runWithoutInput(spec.run),
    principal: spec.principal,
    causation: {
      ...(eventId === undefined ? {} : { eventId }),
      ...(commandId === undefined ? {} : { commandId }),
      ...(lineage === undefined ? {} : { lineage }),
    },
    build: spec.build,
    key: spec.key?.value ?? null,
    ordering: spec.ordering ?? 'none',
    runAt: job.runAt,
    createdAt: spec.createdAt,
    startedAt: job.startedAt,
    attempt: job.attempt,
    worker: job.worker,
    leaseUntil: job.leaseUntil,
    lostLeases: job.lostLeases,
    deadLetter: spec.deadLetter ?? null,
    lane: {
      id: String(lane.id),
      capabilities: jobCapabilities(lane.capabilitySet),
      priority: jobPriorityName(lane.priority),
      cap: lane.cap,
      running: lane.taken - lane.done,
    },
    group:
      group === undefined
        ? null
        : {
            id: group.id,
            concurrency: group.concurrency,
            running: group.running,
            blockedUntil: group.blockedUntil,
          },
  };
}

function finishOf(row: MemoryHistory): NonNullable<JobRecord['finished']> {
  return {
    outcome: row.outcome,
    attempts: row.attempts,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    error: row.error,
  };
}

/**
 * `JobStore.inspect` over the queue tables as maps: the kept rows of the scopes the unit reaches,
 * lowest id first, each with its history row; an `id` read also answers a job that only history
 * still knows. No row carries an input.
 */
export function memoryJobInspect(
  ctx: MemoryUnitContext,
  query: Parameters<JobStore['inspect']>[0],
): readonly JobRecord[] {
  checkInspectQuery(query);
  const wanted = query.id === undefined ? undefined : Number(query.id);
  const matches: { readonly id: number; readonly record: JobRecord }[] = [];
  for (const tables of memoryJobScopes(ctx)) {
    const history = tables.history();
    let sawKept = false;
    for (const job of tables.jobs().values()) {
      if (wanted !== undefined && job.id !== wanted) continue;
      sawKept = true;
      if (query.queue !== undefined && job.spec.queue !== query.queue) continue;
      if (query.states !== undefined && !query.states.includes(job.state)) continue;
      const finished = history.get(String(job.id));
      matches.push({
        id: job.id,
        record: {
          id: String(job.id),
          scopeId: job.scopeId,
          queue: job.spec.queue,
          kind: job.spec.kind,
          kept: keptOf(ctx, tables, job),
          finished: finished === undefined ? null : finishOf(finished),
        },
      });
    }
    if (wanted === undefined || sawKept || query.states !== undefined) continue;
    for (const row of history.values()) {
      if (Number(row.jobId) !== wanted) continue;
      if (query.queue !== undefined && row.queue !== query.queue) continue;
      matches.push({
        id: wanted,
        record: {
          id: row.jobId,
          scopeId: row.scopeId,
          queue: row.queue,
          kind: row.kind,
          kept: null,
          finished: finishOf(row),
        },
      });
    }
  }
  return matches
    .sort((a, b) => a.id - b.id)
    .slice(0, query.limit)
    .map((match) => match.record);
}
