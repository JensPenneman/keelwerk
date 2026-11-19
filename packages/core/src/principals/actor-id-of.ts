import type { Principal } from './principal.ts';

/**
 * The id the actor of an event or a job carries: a user's subject, a service's id, otherwise the
 * principal id of its reference (null for anonymous and kernel work).
 */
export function actorIdOf(principal: Principal): string | null {
  if (principal.kind === 'user') return principal.subject;
  if (principal.kind === 'service') return principal.id;
  return principal.ref?.principalId ?? null;
}
