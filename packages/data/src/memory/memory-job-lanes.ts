import type { JobLane, JobStore } from '@keelwerk/core';
import { checkInspectQuery } from '../sql/check-inspect-query.ts';
import { jobCapabilities } from '../sql/job-capabilities.ts';
import { jobPriorityName } from '../sql/job-priority-name.ts';
import { memoryJobIsQueued } from './memory-job-is-queued.ts';
import { memoryJobScopes } from './memory-job-scopes.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

/**
 * `JobStore.lanes` over the lane tables as maps: every lane of the scopes the unit reaches with its
 * load, busiest first (due, then running, then queued, all descending, then lane id).
 */
export function memoryJobLanes(
  ctx: MemoryUnitContext,
  query: Parameters<JobStore['lanes']>[0],
): readonly JobLane[] {
  checkInspectQuery(query);
  const now = ctx.clock.now();
  const lanes: { readonly order: number; readonly lane: JobLane }[] = [];
  for (const tables of memoryJobScopes(ctx)) {
    const jobs = [...tables.jobs().values()];
    for (const [key, lane] of tables.lanes()) {
      if (query.queue !== undefined && lane.queue !== query.queue) continue;
      const ofLane = jobs.filter((job) => job.laneKey === key);
      const due = ofLane.filter(
        (job) => job.state === 'available' && Temporal.Instant.compare(job.runAt, now) <= 0,
      );
      const oldest = due
        .map((job) => job.runAt)
        .sort((a, b) => Temporal.Instant.compare(a, b))
        .at(0);
      lanes.push({
        order: lane.id,
        lane: {
          id: String(lane.id),
          scopeId: lane.scopeId,
          queue: lane.queue,
          capabilities: jobCapabilities(lane.capabilitySet),
          priority: jobPriorityName(lane.priority),
          cap: lane.cap,
          weight: lane.weight,
          running: lane.taken - lane.done,
          due: due.length,
          queued: ofLane.filter(memoryJobIsQueued).length,
          dead: ofLane.filter((job) => job.state === 'dead').length,
          oldestDueAt: oldest ?? null,
        },
      });
    }
  }
  return lanes
    .sort(
      (a, b) =>
        b.lane.due - a.lane.due ||
        b.lane.running - a.lane.running ||
        b.lane.queued - a.lane.queued ||
        a.order - b.order,
    )
    .slice(0, query.limit)
    .map((entry) => entry.lane);
}
