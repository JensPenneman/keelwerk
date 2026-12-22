import type { JobId, WireError } from '@keelwerk/core';
import { memoryJobScopes } from './memory-job-scopes.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

/**
 * Removes the dead job `id` (9.5.4). Its `dead` history row stays; when retention removed it, one is
 * written with `error`. False when the unit's reach holds no dead job `id`.
 */
export function memoryJobDiscard(ctx: MemoryUnitContext, id: JobId, error: WireError): boolean {
  ctx.writable();
  for (const tables of memoryJobScopes(ctx)) {
    const job = tables.jobs().get(id);
    if (job === undefined || job.state !== 'dead') continue;
    tables.deleteJob(job.id);
    if (!tables.history().has(id)) {
      tables.putHistory({
        scopeId: tables.scopeId,
        jobId: id,
        queue: job.spec.queue,
        kind: job.spec.kind,
        outcome: 'dead',
        attempts: job.attempt,
        startedAt: job.startedAt,
        finishedAt: ctx.clock.now(),
        error,
      });
    }
    return true;
  }
  return false;
}
