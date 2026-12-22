import type { JobId } from '@keelwerk/core';
import { memoryAdjustLane } from './memory-adjust-lane.ts';
import { memoryJobScopes } from './memory-job-scopes.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

/**
 * Puts the dead job `id` back to work (9.5.4): `waiting` while another job of its FIFO key that is
 * not dead is kept in its lane, else `available` now and counted on its lane. False when the unit's
 * reach holds no dead job `id`.
 */
export function memoryJobReplay(ctx: MemoryUnitContext, id: JobId): boolean {
  ctx.writable();
  for (const tables of memoryJobScopes(ctx)) {
    const job = tables.jobs().get(id);
    if (job === undefined || job.state !== 'dead') continue;
    const key = job.spec.key?.value;
    const follower =
      job.spec.ordering === 'fifo-per-key' &&
      key !== undefined &&
      [...tables.jobs().values()].some(
        (other) =>
          other.laneKey === job.laneKey && other.spec.key?.value === key && other.state !== 'dead',
      );
    const state = follower ? 'waiting' : 'available';
    tables.putJob({
      ...job,
      state,
      attempt: 0,
      lostLeases: 0,
      runAt: ctx.clock.now(),
      startedAt: null,
    });
    tables.deleteHistory(id);
    if (state === 'available') {
      memoryAdjustLane(tables, job.laneKey, (lane) => ({ ...lane, enqueued: lane.enqueued + 1 }));
      ctx.readied.ready(job.spec.queue);
    }
    return true;
  }
  return false;
}
