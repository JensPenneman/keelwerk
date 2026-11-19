import type { ActorRef } from '../principals/actor-ref.ts';

/** What `core.pauseQueue` answers: the stored pause; `pausedAt` an ISO instant. */
export interface QueuePauseDocument {
  readonly namespace: string | null;
  readonly queue: string;
  readonly scopeId: string | null;
  readonly pausedBy: ActorRef;
  readonly reason: string;
  readonly pausedAt: string;
}
