import type { QueuePause } from '../jobs/queue-pause.ts';

/** The rows of kw__control.kw_queue_pauses (S-121); the key is (namespaceId, queue, scopeId), nulls included. */
export interface QueuePauses {
  /** Every row of `queue`, in full: namespace id then scope id order, null first. */
  list(queue: string): Promise<readonly QueuePause[]>;
  /** The first `limit` rows of every queue (1 to 10000, else `validation`): queue, then namespace id, then scope id order, null first. */
  listAll(limit: number): Promise<readonly QueuePause[]>;
  /** Inserts the row, or replaces pausedBy, reason and pausedAt of the row with the same key. */
  pause(pause: QueuePause): Promise<void>;
  /** Deletes the row of exactly this key; answers whether there was one. */
  resume(key: Pick<QueuePause, 'namespaceId' | 'queue' | 'scopeId'>): Promise<boolean>;
}
