import type { ActionEntry } from '../registry/action-entry.ts';

/** A generated `set` that names a state: two of them must not both commit on the same token (section 6.7). */
function carriesState(kind: string | undefined, input: unknown): boolean {
  if (kind !== 'set' || typeof input !== 'object' || input === null) return false;
  const state: unknown = Reflect.get(input, 'ifInState');
  return state !== undefined && state !== null;
}

/**
 * The isolation the unit of a top-level command opens at (section 14.3.6): the level the command
 * declares, else serializable for a generated `set` with `ifInState`, else none. A command run by an
 * `invoke` runs in the unit of the command that invoked it and never opens its own.
 */
export function unitIsolationOf(
  action: ActionEntry,
  input: unknown,
): 'read-committed' | 'serializable' | undefined {
  return action.isolation ?? (carriesState(action.generated, input) ? 'serializable' : undefined);
}
