import type { StreamRef, WireError } from '@keelwerk/core';
import { conformanceId, conformanceScopes } from '@keelwerk/data/conformance';
import { expect, test } from 'vitest';
import type { ConsumerKit } from './consumer-kit.ts';
import { failureOf } from './failure-of.ts';

const { tenantA, tenantB } = conformanceScopes;
// tenantA's id sorts before tenantB's.
const first = tenantA.tenantId;
const second = tenantB.tenantId;

const streamOf = (n: number): StreamRef => ({ type: 'library.book', id: conformanceId(n) });
const errorOf = (code: string): WireError => ({
  kind: 'internal',
  code,
  message: 'a personal value: ada@example.org',
  retryable: false,
  requestId: 'request-1',
});
const refused = { kind: 'validation', code: 'core.malformed_request' };

/** The listings of every consumer's lease rows and parked streams, for the operator (section 14.3.2). */
export function consumerListingCases(kit: ConsumerKit): void {
  const { clock, inA, inB, inNs } = kit;

  test('leases lists every consumer lease row of the namespace, ordered by consumer, expired rows too', async () => {
    expect(await inNs((unit) => unit.consumers.leases())).toEqual([]);
    await inNs((unit) => unit.consumers.acquireLease('listing-b', 'owner-b', 1500));
    await inNs((unit) => unit.consumers.acquireLease('listing-a', 'owner-a', 60_000));
    clock().advance(2000);
    const rows = await inNs((unit) => unit.consumers.leases());
    expect(rows.map((row) => [row.consumer, row.owner])).toEqual([
      ['listing-a', 'owner-a'],
      ['listing-b', 'owner-b'],
    ]);
    const now = clock().now();
    expect(Temporal.Instant.compare(rows[0]?.expiresAt ?? now, now)).toBeGreaterThan(0);
    expect(Temporal.Instant.compare(rows[1]?.expiresAt ?? now, now)).toBeLessThan(0);
  });

  test('leases belongs to namespace-scope units', async () => {
    expect(await failureOf(inA((unit) => unit.consumers.leases()))).toEqual({
      kind: 'forbidden',
      code: 'core.forbidden',
    });
  });

  test('parkedStreams lists every consumer parked streams in a namespace-scope unit and only the unit scope in a scoped unit, ordered by consumer, scope, from, type and id', async () => {
    await inA((unit) =>
      unit.consumers.park('listing-b', streamOf(1), 5n, errorOf('core.internal')),
    );
    await inA((unit) =>
      unit.consumers.park('listing-a', streamOf(2), 9n, errorOf('core.internal')),
    );
    await inB((unit) =>
      unit.consumers.park('listing-a', streamOf(3), 2n, errorOf('core.internal')),
    );
    const rows = await inNs((unit) => unit.consumers.parkedStreams(10));
    expect(rows.map((row) => [row.consumer, row.scopeId, row.from])).toEqual([
      ['listing-a', first, 9n],
      ['listing-a', second, 2n],
      ['listing-b', first, 5n],
    ]);
    const scoped = await inA((unit) => unit.consumers.parkedStreams(10));
    expect(scoped.map((row) => [row.consumer, row.scopeId, row.from])).toEqual([
      ['listing-a', first, 9n],
      ['listing-b', first, 5n],
    ]);
    expect(scoped[0]).toMatchObject({ stream: streamOf(2), attempts: 1 });
  });

  test('parkedStreams stops at the limit', async () => {
    for (const n of [1, 2, 3]) {
      await inA((unit) =>
        unit.consumers.park(`listing-${n}`, streamOf(n), 1n, errorOf('core.internal')),
      );
    }
    const all = await inNs((unit) => unit.consumers.parkedStreams(10_000));
    expect(all).toHaveLength(3);
    expect(await inNs((unit) => unit.consumers.parkedStreams(2))).toEqual(all.slice(0, 2));
  });

  test('parkedStreams refuses a limit of 0, of 1.5 and of 10001 as core.malformed_request, and takes 10000', async () => {
    for (const limit of [0, 1.5, 10_001]) {
      expect(await failureOf(inNs((unit) => unit.consumers.parkedStreams(limit)))).toEqual(refused);
    }
    expect(await inNs((unit) => unit.consumers.parkedStreams(10_000))).toEqual([]);
  });
}
