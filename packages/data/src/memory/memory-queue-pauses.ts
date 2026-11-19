import type { QueuePause, QueuePauses } from '@keelwerk/core';
import { memoryM2Collections } from './memory-m2-collections.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

type PauseKey = Pick<QueuePause, 'namespaceId' | 'queue' | 'scopeId'>;

const keyOf = (key: PauseKey): string =>
  `${key.namespaceId ?? ''}\u0000${key.queue}\u0000${key.scopeId ?? ''}`;

const order = (a: string | null, b: string | null): number => {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
};

/** kw_queue_pauses in the in-memory adapter (S-121); only deployment-scope units have this store. */
export function memoryQueuePauses(ctx: MemoryUnitContext): QueuePauses {
  const collection = memoryM2Collections.queuePauses;
  return {
    list: async (queue) =>
      [...ctx.tx.read<QueuePause>(collection).values()]
        .filter((pause) => pause.queue === queue)
        .sort((a, b) => order(a.namespaceId, b.namespaceId) || order(a.scopeId, b.scopeId)),
    pause: async (pause) => {
      ctx.writable();
      ctx.tx.write<QueuePause>(collection).set(keyOf(pause), pause);
    },
    resume: async (key) => {
      ctx.writable();
      return ctx.tx.write<QueuePause>(collection).delete(keyOf(key));
    },
  };
}
