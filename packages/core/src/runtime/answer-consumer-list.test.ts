import { describe, expect, it } from 'vitest';
import type { ConsumerLeaseRow } from '../storage/consumer-lease-row.ts';
import type { ConsumerParkedStream } from '../storage/consumer-parked-stream.ts';
import type { QueueSource } from '../worker/queue-source.ts';
import { answerConsumerList } from './answer-consumer-list.ts';

interface Call {
  readonly namespace: string;
  readonly scope: unknown;
  readonly options: unknown;
  readonly limit: number;
}

function lease(consumer: string): ConsumerLeaseRow {
  return {
    consumer,
    owner: `owner-${consumer}`,
    expiresAt: Temporal.Instant.from('2026-12-01T10:00:00Z'),
  };
}

function parkedRow(consumer: string, from: bigint, id = 's1'): ConsumerParkedStream {
  return {
    consumer,
    scopeId: 'scope-1',
    stream: { type: 'accounts.profile', id },
    from: from as never,
    attempts: 3,
    lastError: { kind: 'conflict', code: 'billing.stale', message: 'card 4242' } as never,
    parkedAt: Temporal.Instant.from('2026-12-02T11:30:00Z'),
  };
}

function source(
  id: string,
  leases: readonly ConsumerLeaseRow[],
  parked: readonly ConsumerParkedStream[],
  calls: Call[] = [],
): QueueSource {
  return {
    namespace: { id },
    handle: {
      adapter: {
        unit: (
          namespace: { id: string },
          scope: unknown,
          fn: (unit: unknown) => unknown,
          options: unknown,
        ) =>
          fn({
            consumers: {
              leases: () => Promise.resolve(leases),
              parkedStreams: (limit: number) => {
                calls.push({ namespace: namespace.id, scope, options, limit });
                return Promise.resolve(parked);
              },
            },
          }),
      },
    },
  } as unknown as QueueSource;
}

describe('answerConsumerList', () => {
  it('lists the lease rows and parked streams of every source as documents, in source order', async () => {
    const answer = await answerConsumerList([
      source('ns-1', [lease('mail')], [parkedRow('mail', 42n)]),
      source('ns-2', [lease('search')], [parkedRow('search', 7n, 's2')]),
    ]);
    expect(answer.items).toEqual([
      {
        namespace: 'ns-1',
        consumer: 'mail',
        leaseOwner: 'owner-mail',
        leaseExpiresAt: '2026-12-01T10:00:00Z',
      },
      {
        namespace: 'ns-2',
        consumer: 'search',
        leaseOwner: 'owner-search',
        leaseExpiresAt: '2026-12-01T10:00:00Z',
      },
    ]);
    expect(answer.parked).toEqual([
      {
        namespace: 'ns-1',
        consumer: 'mail',
        scopeId: 'scope-1',
        streamType: 'accounts.profile',
        streamId: 's1',
        from: '42',
        attempts: 3,
        error: 'billing.stale',
        parkedAt: '2026-12-02T11:30:00Z',
      },
      expect.objectContaining({ namespace: 'ns-2', from: '7', streamId: 's2' }),
    ]);
    expect(JSON.stringify(answer)).not.toContain('card 4242');
  });

  it('each source is read in one read-only namespace-scope unit with the reason core.consumerList, asking 1001 parked streams', async () => {
    const calls: Call[] = [];
    await answerConsumerList([source('ns-1', [], [], calls), source('ns-2', [], [], calls)]);
    const unit = {
      scope: { level: 'namespace', reason: 'core.consumerList' },
      options: { readOnly: true },
      limit: 1001,
    };
    expect(calls).toEqual([
      { namespace: 'ns-1', ...unit },
      { namespace: 'ns-2', ...unit },
    ]);
  });

  it('cuts each list at 1000 and says truncated', async () => {
    const many = (count: number) => Array.from({ length: count }, (_, i) => lease(`c${i}`));
    const rows = (count: number) =>
      Array.from({ length: count }, (_, i) => parkedRow('mail', BigInt(i), `s${i}`));
    const over = await answerConsumerList([
      source('ns-1', many(1001), rows(600)),
      source('ns-2', [], rows(401)),
    ]);
    expect(over.items).toHaveLength(1000);
    expect(over.parked).toHaveLength(1000);
    expect(over.truncated).toBe(true);
    const parkedOnly = await answerConsumerList([source('ns-1', many(3), rows(1001))]);
    expect(parkedOnly.parked).toHaveLength(1000);
    expect(parkedOnly.truncated).toBe(true);
    const exact = await answerConsumerList([
      source('ns-1', many(1000), rows(500)),
      source('ns-2', [], rows(500)),
    ]);
    expect(exact.items).toHaveLength(1000);
    expect(exact.parked).toHaveLength(1000);
    expect(exact.truncated).toBe(false);
  });
});
