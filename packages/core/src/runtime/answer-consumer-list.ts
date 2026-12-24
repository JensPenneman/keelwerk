import type { ConsumerListDocument } from '../core-module/consumer-list-document.ts';
import type { QueueSource } from '../worker/queue-source.ts';

const limit = 1000;

/**
 * `core.consumerList`: per source, one read-only namespace-scope unit reads the lease rows and the
 * first 1001 parked streams; the rows become documents in source order and each list is cut at 1000,
 * `truncated` true when one was.
 */
export async function answerConsumerList(
  sources: readonly QueueSource[],
): Promise<ConsumerListDocument> {
  const perSource = await Promise.all(
    sources.map(async (source) => ({
      namespace: source.namespace.id,
      ...(await source.handle.adapter.unit(
        source.namespace,
        { level: 'namespace', reason: 'core.consumerList' },
        async (unit) => ({
          leases: await unit.consumers.leases(),
          parked: await unit.consumers.parkedStreams(limit + 1),
        }),
        { readOnly: true },
      )),
    })),
  );
  const items = perSource.flatMap(({ namespace, leases }) =>
    leases.map((row) => ({
      namespace,
      consumer: row.consumer,
      leaseOwner: row.owner,
      leaseExpiresAt: row.expiresAt.toString(),
    })),
  );
  const parked = perSource.flatMap(({ namespace, parked: rows }) =>
    rows.map((row) => ({
      namespace,
      consumer: row.consumer,
      scopeId: row.scopeId,
      streamType: row.stream.type,
      streamId: row.stream.id,
      from: String(row.from),
      attempts: row.attempts,
      error: row.lastError.code,
      parkedAt: row.parkedAt.toString(),
    })),
  );
  return {
    items: items.slice(0, limit),
    parked: parked.slice(0, limit),
    truncated: items.length > limit || parked.length > limit,
  };
}
