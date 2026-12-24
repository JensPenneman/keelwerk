import type { ConsumerStore } from '@keelwerk/core';
import { consumerForbidden } from '../sql/consumer-forbidden.ts';
import { memoryM2Collections } from './memory-m2-collections.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

interface Lease {
  readonly owner: string;
  readonly expiresAt: Temporal.Instant;
}

/** `ConsumerStore.leases` in the in-memory adapter: every lease row, ordered by consumer. */
export async function memoryConsumerLeases(
  ctx: MemoryUnitContext,
): ReturnType<ConsumerStore['leases']> {
  if (ctx.scope.level !== 'namespace') {
    throw consumerForbidden('consumer leases belong to namespace-scope units', ctx.scope);
  }
  return [...ctx.tx.read<Lease>(memoryM2Collections.consumerLeases)]
    .map(([consumer, lease]) => ({ consumer, owner: lease.owner, expiresAt: lease.expiresAt }))
    .sort((a, b) => (a.consumer < b.consumer ? -1 : a.consumer > b.consumer ? 1 : 0));
}
