import type { Registry, StreamRef } from '@keelwerk/core';

/**
 * Whether the id of a row is the id of a principal: its entity names a principal resolver as its
 * `principal` (section 8.5). Any other row's id may be chosen by a caller, so nothing recorded under it
 * is taken for the subject's.
 */
export function isPrincipalRow(registry: Registry, stream: StreamRef): boolean {
  return registry.entities.get(stream.type)?.descriptor.principal !== undefined;
}
