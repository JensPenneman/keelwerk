import type { QueuePause } from '../jobs/queue-pause.ts';

/**
 * What the pauses hold for one source (S-121): a row of `queue` matches when its namespace is null
 * or `namespaceId`; `whole` when a matching row has a null scope; otherwise `scopes` are the scope
 * ids of the matching rows, sorted, without repeats (empty when `whole`).
 */
export function queuePaused(
  pauses: readonly QueuePause[],
  queue: string,
  namespaceId: string,
): { readonly whole: boolean; readonly scopes: readonly string[] } {
  const scopes = new Set<string>();
  for (const pause of pauses) {
    if (pause.queue !== queue) continue;
    if (pause.namespaceId !== null && pause.namespaceId !== namespaceId) continue;
    if (pause.scopeId === null) return { whole: true, scopes: [] };
    scopes.add(pause.scopeId);
  }
  return { whole: false, scopes: [...scopes].sort() };
}
