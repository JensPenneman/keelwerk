import type { RuntimeService } from '../runtime/runtime-service.ts';
import type { Position } from '../storage/position.ts';
import type { StreamRef } from './stream-ref.ts';

/**
 * The deployment-level point `eventWorkers` (mode set, S-154): `consumers()`, `retention()` and
 * `erasure()` of @keelwerk/events, listed in `infrastructure` and sorted into
 * `RuntimeInfrastructure.eventWorkers`. An infrastructure entry: `kind` tags it and it provides no
 * contract.
 */
export interface EventWorker extends RuntimeService {
  readonly kind: 'eventWorker';
  readonly provides: readonly [];
  /** 'asyncReactions' lifts asyncReactionsUnavailable at boot. */
  readonly runs: readonly ('asyncReactions' | 'retention' | 'erasure')[];
  /** Replays a parked stream through the runner of the consumer in this process (`core.unparkStream`); `not_found` when none runs here. */
  readonly unpark?: (
    consumer: string,
    namespaceId: string,
    scopeId: string,
    stream: StreamRef,
  ) => Promise<Position | null>;
}
