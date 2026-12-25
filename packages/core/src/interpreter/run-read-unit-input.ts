import type { ActionEntry } from '../registry/action-entry.ts';
import type { RequestAuthorities } from './request-authorities.ts';
import type { RunReadInput } from './run-read-input.ts';

/** `RunReadInput` without the query, for the module of any action. */
export type RunReadUnitInput = Omit<RunReadInput, 'action' | 'input' | 'transport'> & {
  readonly action: ActionEntry;
  /** The call's input, which a rule's `when` receives in the plan of the invoked query. */
  readonly input?: unknown;
  /** The transport the gate judged the call under (`gateTransportOf`): it selects the rules bound to transports. `null`: unknown, where every deny that lists transports applies. */
  readonly transport: string | null;
  /** The authorities the requests were registered under; absent: a fresh map. */
  readonly authorities?: RequestAuthorities;
};
