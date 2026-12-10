import type { Principal } from './principal.ts';

/** Who a control command is run for: the events name this actor and the request and command that caused them. */
export interface ControlProvenance {
  /** The principal of the events (default: the runtime's system principal). */
  readonly actor: Principal;
  /** The correlation id of the events (default: a fresh id). */
  readonly requestId: string;
  /** The id of the command that caused this one, as the events' causation id (default: none). */
  readonly causationId?: string;
}
