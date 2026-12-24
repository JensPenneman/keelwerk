import type { ConsumerStore, ErrorKind, Position, StreamRef } from '@keelwerk/core';
import { checkListLimit } from '../sql/check-list-limit.ts';
import { parkedLastError } from '../sql/parked-last-error.ts';
import { memoryM2Collections } from './memory-m2-collections.ts';
import type { MemoryUnitContext } from './memory-unit-context.ts';

interface Parked {
  readonly stream: StreamRef;
  readonly from: Position;
  readonly attempts: number;
  readonly error: { readonly kind: ErrorKind; readonly code: string };
  readonly parkedAt: Temporal.Instant;
}

const separator = '\u0000';
const parkedPrefix = memoryM2Collections.parked('');

/** `ConsumerStore.parkedStreams` in the in-memory adapter: the first `limit` parked streams of every consumer. */
export async function memoryParkedStreams(
  ctx: MemoryUnitContext,
  limit: number,
): ReturnType<ConsumerStore['parkedStreams']> {
  checkListLimit(limit);
  const scopeIds =
    ctx.scope.level === 'namespace'
      ? ctx.tx.names(parkedPrefix).map((name) => name.slice(parkedPrefix.length))
      : [ctx.scopeId()];
  const found = scopeIds.flatMap((scopeId) =>
    [...ctx.tx.read<Parked>(memoryM2Collections.parked(scopeId))].map(([key, row]) => ({
      consumer: key.slice(0, key.indexOf(separator)),
      scopeId,
      stream: row.stream,
      from: row.from,
      attempts: row.attempts,
      lastError: parkedLastError(row.error),
      parkedAt: row.parkedAt,
    })),
  );
  return found
    .sort(
      (a, b) =>
        (a.consumer < b.consumer ? -1 : a.consumer > b.consumer ? 1 : 0) ||
        (a.scopeId < b.scopeId ? -1 : a.scopeId > b.scopeId ? 1 : 0) ||
        (a.from < b.from ? -1 : a.from > b.from ? 1 : 0) ||
        (a.stream.type < b.stream.type ? -1 : a.stream.type > b.stream.type ? 1 : 0) ||
        (a.stream.id < b.stream.id ? -1 : a.stream.id > b.stream.id ? 1 : 0),
    )
    .slice(0, limit);
}
