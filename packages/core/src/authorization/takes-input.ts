import type { PrincipalContext } from '../contexts/principal-context.ts';
import type { RuleEntry } from '../registry/rule-entry.ts';

/**
 * Whether a `when` takes the call's input: it declares it, it reads it through a default value or a
 * rest parameter, or it answers otherwise with an input than without. An error it throws is thrown on.
 */
export function takesInput(
  when: NonNullable<RuleEntry['when']>,
  context: PrincipalContext,
): boolean {
  if (when.length > 1) return true;
  let read = false;
  const note = (): undefined => {
    read = true;
  };
  const noted = (): string[] => {
    read = true;
    return [];
  };
  const missing = (): boolean => {
    read = true;
    return false;
  };
  // An input that notes each look at a member of it.
  const traps = { get: note, getOwnPropertyDescriptor: note, has: missing, ownKeys: noted };
  const probe = new Proxy({}, traps);
  const answer = when(context, probe) === true;
  return read || answer !== (when(context, undefined) === true);
}
