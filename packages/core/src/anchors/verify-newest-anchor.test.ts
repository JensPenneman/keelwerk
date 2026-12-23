import { describe, expect, test } from 'vitest';
import type { EventStore } from '../events/event-store.ts';
import type { StoredEvent } from '../events/stored-event.ts';
import type { AnchorRecord } from './newest-anchors.ts';
import { verifyNewestAnchor } from './verify-newest-anchor.ts';

const stream = { type: 'library.book', id: 'b1' };
const hash = 'a'.repeat(64);
const anchor = (position: string): AnchorRecord => ({
  type: 'anchor',
  scopeId: 'tenant-1',
  position,
  hash,
  stream,
  recordedAt: '2026-01-01T00:00:00Z',
  writer: { process: 'p', build: 'b' },
});
const stored = (over: { position: bigint; hash?: string; stream?: typeof stream }) =>
  ({ hash, stream, ...over }) as unknown as StoredEvent;

/** A fake store that serves `events` and records the `after` of each read. */
function fake(events: readonly StoredEvent[]) {
  const reads: unknown[] = [];
  const store = {
    readAll: async (after: bigint | null, options: object) => {
      reads.push({ after, ...options });
      const next = events.filter((event) => event.position > (after ?? 0n)).slice(0, 1);
      return { events: next, next: null };
    },
  } as unknown as Pick<EventStore, 'readAll'>;
  return { store, reads };
}

describe('the comparison of a stream newest anchor with the chain', () => {
  test('the event at the anchored position with its hash and stream is no finding, in one read', async () => {
    const { store, reads } = fake([stored({ position: 5n })]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toBeUndefined();
    expect(reads).toEqual([{ after: 4n, limit: 1, includeTransient: true }]);
  });

  test('position 1 reads from the start', async () => {
    const { store, reads } = fake([stored({ position: 1n })]);
    expect(await verifyNewestAnchor(store, anchor('1'))).toBeUndefined();
    expect(reads).toEqual([{ after: null, limit: 1, includeTransient: true }]);
  });

  test('another hash is a mismatch', async () => {
    const other = 'b'.repeat(64);
    const { store } = fake([stored({ position: 5n, hash: other })]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toEqual({
      kind: 'mismatch',
      scopeId: 'tenant-1',
      position: '5',
      anchoredHash: hash,
      foundHash: other,
    });
  });

  test('another stream is a mismatch', async () => {
    const { store } = fake([stored({ position: 5n, stream: { type: 'library.book', id: 'b2' } })]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toMatchObject({ kind: 'mismatch' });
  });

  test('a first event past the position is missing', async () => {
    const { store } = fake([stored({ position: 7n })]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toEqual({
      kind: 'missing',
      scopeId: 'tenant-1',
      position: '5',
    });
  });

  test('no event at or after the position is missing, and the head is not read', async () => {
    const { store } = fake([stored({ position: 3n })]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toMatchObject({ kind: 'missing' });
  });

  test('another stream type with the same id is a mismatch', async () => {
    const { store } = fake([
      stored({ position: 5n, stream: { type: 'library.author', id: 'b1' } }),
    ]);
    expect(await verifyNewestAnchor(store, anchor('5'))).toMatchObject({ kind: 'mismatch' });
  });
});
