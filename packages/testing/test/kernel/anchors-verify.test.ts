import type { DataAdapter, Unit } from '@keelwerk/core';
import { connectRewindCheck, createAnchorWriter, verifyAnchors } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { arraySink, bookShelf, targetsOf, tenantId, writer } from './support/anchor-kit.ts';
import { clock as fixedClock, open, silent } from './support/run-read-kit.ts';

/** The adapter with the unit's event store replaced by `over(events)` merged over it. */
function withEvents(adapter: DataAdapter, over: (events: Unit['events']) => object): DataAdapter {
  return {
    ...adapter,
    unit: (namespace, scope, fn, options) =>
      adapter.unit(
        namespace,
        scope,
        (unit): Promise<never> | ReturnType<typeof fn> =>
          fn({ ...unit, events: { ...unit.events, ...over(unit.events) } } as Unit),
        options,
      ),
  };
}

/** Counts the reads that `verifyAnchors` makes through the adapter. */
function counting(adapter: DataAdapter) {
  const counts = { readAll: 0, head: 0 };
  const counted = withEvents(adapter, (events) => ({
    readAll: (...args: Parameters<typeof events.readAll>) => {
      counts.readAll += 1;
      return events.readAll(...args);
    },
    head: (...args: Parameters<typeof events.head>) => {
      counts.head += 1;
      return events.head(...args);
    },
  }));
  return { counted, counts };
}

/** Two anchors of two streams: the first stream's anchor is the older. */
async function twoStreams() {
  const addBooks = bookShelf();
  const adapter = open();
  const sink = arraySink();
  const anchoring = createAnchorWriter({
    sinks: [sink],
    clock: fixedClock,
    writer,
    resolve: targetsOf(adapter),
    log: silent,
  });
  await addBooks(adapter, 1);
  await anchoring.onBatch([tenantId]);
  await addBooks(adapter, 1);
  await anchoring.anchorNow([tenantId]);
  const [r1, r2] = sink.records;
  if (r1?.type !== 'anchor' || r2?.type !== 'anchor')
    throw new Error('two anchors were not written');
  expect(r2.stream.id).not.toBe(r1.stream.id);
  expect(BigInt(r2.position)).toBeGreaterThan(BigInt(r1.position));
  return { adapter, r1, r2 };
}

describe('verification against the anchors', () => {
  test('a chain with its newest anchor verifies, and a scope the lookup does not answer is unresolved', async () => {
    const addBooks = bookShelf();
    const adapter = open();
    await addBooks(adapter, 2);
    const sink = arraySink();
    await createAnchorWriter({
      sinks: [sink],
      clock: fixedClock,
      writer,
      resolve: targetsOf(adapter),
      log: silent,
    }).onBatch([tenantId]);
    expect(await verifyAnchors([sink], targetsOf(adapter))).toEqual({
      checked: 1,
      unresolved: [],
      findings: [],
    });
    expect(await connectRewindCheck([sink], targetsOf(adapter))).toEqual([]);
    expect((await verifyAnchors([sink], async () => new Map())).unresolved).toEqual([tenantId]);
  });

  test('a forged hash at the newest anchored position is a mismatch', async () => {
    const { adapter, r1 } = await twoStreams();
    const forged = arraySink();
    forged.records.push({ ...r1, hash: 'f'.repeat(64) });
    expect((await verifyAnchors([forged], targetsOf(adapter))).findings).toEqual([
      expect.objectContaining({ kind: 'mismatch', scopeId: tenantId, position: r1.position }),
    ]);
  });

  test('a newest anchor past the head is missing and behind', async () => {
    const { adapter, r1 } = await twoStreams();
    const past = arraySink();
    past.records.push(r1, { ...r1, position: '9' });
    expect((await verifyAnchors([past], targetsOf(adapter))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', scopeId: tenantId, position: '9' }),
      expect.objectContaining({
        kind: 'behind',
        scopeId: tenantId,
        head: expect.any(String),
        newest: '9',
      }),
    ]);
    expect(await connectRewindCheck([past], targetsOf(adapter))).toEqual([tenantId]);
  });

  test('a rewritten stream that does not hold the scope newest anchor is a mismatch', async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push({ ...r1, hash: 'f'.repeat(64) }, r2);
    expect((await verifyAnchors([sink], targetsOf(adapter))).findings).toEqual([
      expect.objectContaining({ kind: 'mismatch', scopeId: tenantId, position: r1.position }),
    ]);
  });

  test('a whole anchored stream that was deleted is missing', async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, r2);
    const deleted = withEvents(adapter, (events) => ({
      readAll: async (...args: Parameters<typeof events.readAll>) => {
        const page = await events.readAll(...args);
        return { ...page, events: page.events.filter((event) => event.stream.id !== r1.stream.id) };
      },
    }));
    expect((await verifyAnchors([sink], targetsOf(deleted))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', scopeId: tenantId, position: r1.position }),
    ]);
  });

  test("each anchored stream's newest anchor is read once, and an older anchor of a stream is not", async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, { ...r2, position: r1.position, hash: 'f'.repeat(64) }, r2);
    const { counted, counts } = counting(adapter);
    expect(await verifyAnchors([sink], targetsOf(counted))).toEqual({
      checked: 2,
      unresolved: [],
      findings: [],
    });
    expect(counts).toEqual({ readAll: 2, head: 0 });
  });
});

describe('the sweep of the newest anchors (decision 454)', () => {
  test('anchors are compared in position order, so the newest read first still gives behind', async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push({ ...r2, position: '9' }, r1);
    expect((await verifyAnchors([sink], targetsOf(adapter))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', position: '9' }),
      expect.objectContaining({ kind: 'behind', newest: '9' }),
    ]);
  });

  test('positions are compared as numbers: 10 is newer than 9', async () => {
    const { adapter, r1 } = await twoStreams();
    const sink = arraySink();
    sink.records.push({ ...r1, position: '10' }, { ...r1, position: '9' });
    expect((await verifyAnchors([sink], targetsOf(adapter))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', position: '10' }),
      expect.objectContaining({ kind: 'behind', newest: '10' }),
    ]);
  });

  test('two sinks with different hashes at one newest position are both compared', async () => {
    const { adapter, r1 } = await twoStreams();
    const [a, b] = [arraySink(), arraySink()];
    a.records.push(r1);
    b.records.push({ ...r1, hash: 'f'.repeat(64) });
    const verdict = await verifyAnchors([a, b], targetsOf(adapter));
    expect(verdict.checked).toBe(2);
    expect(verdict.findings).toEqual([
      expect.objectContaining({ kind: 'mismatch', anchoredHash: 'f'.repeat(64) }),
    ]);
  });

  test('the same anchor in two sinks is compared once', async () => {
    const { adapter, r1 } = await twoStreams();
    const [a, b] = [arraySink(), arraySink()];
    a.records.push(r1);
    b.records.push(r1);
    expect(await verifyAnchors([a, b], targetsOf(adapter))).toEqual({
      checked: 1,
      unresolved: [],
      findings: [],
    });
  });

  test("the head is not read when only an older stream's anchor is missing", async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, r2);
    const deleted = withEvents(adapter, (events) => ({
      readAll: async (...args: Parameters<typeof events.readAll>) => {
        const page = await events.readAll(...args);
        return { ...page, events: page.events.filter((event) => event.stream.id !== r1.stream.id) };
      },
    }));
    const { counted, counts } = counting(deleted);
    expect((await verifyAnchors([sink], targetsOf(counted))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', position: r1.position }),
    ]);
    expect(counts).toEqual({ readAll: 2, head: 0 });
  });

  test('an older anchor of a stream read after its newest is dropped', async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, r2, { ...r2, position: r1.position, hash: 'f'.repeat(64) });
    const { counted, counts } = counting(adapter);
    expect(await verifyAnchors([sink], targetsOf(counted))).toEqual({
      checked: 2,
      unresolved: [],
      findings: [],
    });
    expect(counts).toEqual({ readAll: 2, head: 0 });
  });

  test('a mismatch at the scope newest anchor reads no head', async () => {
    const { adapter, r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, { ...r2, hash: 'f'.repeat(64) });
    const { counted, counts } = counting(adapter);
    expect((await verifyAnchors([sink], targetsOf(counted))).findings).toEqual([
      expect.objectContaining({ kind: 'mismatch', position: r2.position }),
    ]);
    expect(counts).toEqual({ readAll: 2, head: 0 });
  });

  test('a scope restored to before its first event is behind with a null head', async () => {
    const { r1, r2 } = await twoStreams();
    const sink = arraySink();
    sink.records.push(r1, r2);
    expect((await verifyAnchors([sink], targetsOf(open()))).findings).toEqual([
      expect.objectContaining({ kind: 'missing', position: r1.position }),
      expect.objectContaining({ kind: 'missing', position: r2.position }),
      { kind: 'behind', scopeId: tenantId, head: null, newest: r2.position },
    ]);
  });

  test('a hash that two of three sinks hold at one position is compared once', async () => {
    const { adapter, r1 } = await twoStreams();
    const [a, b, c] = [arraySink(), arraySink(), arraySink()];
    a.records.push(r1);
    b.records.push({ ...r1, hash: 'f'.repeat(64) });
    c.records.push({ ...r1, hash: 'f'.repeat(64) });
    const verdict = await verifyAnchors([a, b, c], targetsOf(adapter));
    expect(verdict.checked).toBe(2);
    expect(verdict.findings).toEqual([
      expect.objectContaining({ kind: 'mismatch', anchoredHash: 'f'.repeat(64) }),
    ]);
  });
});
