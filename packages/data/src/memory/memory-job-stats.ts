import type { WorkClassStats } from '@keelwerk/core';
import { jobCapabilities } from '../sql/job-capabilities.ts';
import { memoryJobIsQueued } from './memory-job-is-queued.ts';
import { memoryJobScopes } from './memory-job-scopes.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

/**
 * Statistics per queue and capability set from the lane tables (21.4). Arrivals are the jobs
 * created in the last minute over sixty seconds; the mean run time comes from the history of
 * the queue; the SLO is the queue's configuration, which the store does not hold, so it is 0.
 */
export function memoryJobStats(
  ctx: MemoryUnitContext,
  queue?: string,
  scopeIds?: readonly string[],
): readonly WorkClassStats[] {
  const now = ctx.clock.now();
  const minuteAgo = now.subtract({ seconds: 60 }).epochMilliseconds;
  const classes = new Map<string, WorkClassStats>();
  const scopes = memoryJobScopes(ctx).filter(
    (tables) => scopeIds === undefined || scopeIds.includes(tables.scopeId),
  );
  const runs = new Map<string, { total: number; count: number }>();
  for (const tables of scopes)
    for (const row of tables.history().values()) {
      if (row.startedAt === null) continue;
      const seconds = (row.finishedAt.epochMilliseconds - row.startedAt.epochMilliseconds) / 1000;
      const run = runs.get(row.queue) ?? { total: 0, count: 0 };
      runs.set(row.queue, { total: run.total + seconds, count: run.count + 1 });
    }
  const meanByQueue = new Map([...runs].map(([name, run]) => [name, run.total / run.count]));
  for (const tables of scopes) {
    for (const lane of tables.lanes().values()) {
      if (queue !== undefined && lane.queue !== queue) continue;
      const key = `${lane.queue}\u0000${lane.capabilitySet}`;
      const before = classes.get(key);
      const jobs = [...tables.jobs().values()].filter(
        (job) => job.laneKey === `${lane.queue}\u0000${lane.capabilitySet}\u0000${lane.priority}`,
      );
      const due = jobs.filter(
        (job) => job.state === 'available' && Temporal.Instant.compare(job.runAt, now) <= 0,
      );
      const waits = due.map((job) => (now.epochMilliseconds - job.runAt.epochMilliseconds) / 1000);
      const upcoming = jobs
        .filter((job) => job.state === 'scheduled' || job.state === 'available')
        .map((job) => job.runAt)
        .sort((a, b) => Temporal.Instant.compare(a, b))
        .at(0);
      const arrivals = jobs.filter(
        (job) => job.spec.createdAt.epochMilliseconds >= minuteAgo,
      ).length;
      classes.set(key, {
        queue: lane.queue,
        capabilities: jobCapabilities(lane.capabilitySet),
        due: (before?.due ?? 0) + due.length,
        oldestDueSeconds: Math.max(before?.oldestDueSeconds ?? 0, ...waits),
        arrivalsPerSecond: (before?.arrivalsPerSecond ?? 0) + arrivals / 60,
        meanRunSeconds: meanByQueue.get(lane.queue) ?? 0,
        running: (before?.running ?? 0) + (lane.taken - lane.done),
        queued: (before?.queued ?? 0) + jobs.filter(memoryJobIsQueued).length,
        dead: (before?.dead ?? 0) + jobs.filter((job) => job.state === 'dead').length,
        nextDueAt:
          before?.nextDueAt == null ||
          (upcoming !== undefined && Temporal.Instant.compare(upcoming, before.nextDueAt) < 0)
            ? (upcoming ?? before?.nextDueAt ?? null)
            : before.nextDueAt,
        sloSeconds: 0,
      });
    }
  }
  return [...classes.values()].sort(
    (a, b) =>
      a.queue.localeCompare(b.queue) || a.capabilities.join().localeCompare(b.capabilities.join()),
  );
}
