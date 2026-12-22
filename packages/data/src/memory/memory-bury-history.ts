import type { WireError } from '@keelwerk/core';
import type { MemoryJob } from './memory-job.ts';
import type { MemoryJobTables } from './memory-job-tables.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

/** The `dead` history row of a buried job: no attempt, no start, the error it died of. */
export function memoryBuryHistory(
  ctx: MemoryUnitContext,
  tables: MemoryJobTables,
  job: MemoryJob,
  error: WireError,
): void {
  tables.putHistory({
    scopeId: tables.scopeId,
    jobId: String(job.id),
    queue: job.spec.queue,
    kind: job.spec.kind,
    outcome: 'dead',
    attempts: 0,
    startedAt: null,
    finishedAt: ctx.clock.now(),
    error,
  });
}
