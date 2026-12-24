import type { DataAdapter, NamespaceRef, Unit } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { doctorReadBounds } from '../../src/doctor/doctor-read-bounds.ts';
import { namespaceSourceOf } from '../../src/doctor/namespace-source-of.ts';
import type { WorkSource } from '../../src/doctor/work-reader.ts';
import { workReaderOf } from '../../src/doctor/work-reader-of.ts';
import { createFakeHost } from '../support/fake-host.ts';

const now = Temporal.Instant.from('2026-12-24T10:00:00Z');

/** A source whose unit is the given fake, cast to `Unit`. */
const sourceOf = (label: string, unit: object): WorkSource => ({
  label,
  source: { read: (fn) => fn(unit as unknown as Unit) },
});

const statsOf = (rows: readonly { queue: string; dead: number }[]) => ({
  jobs: { stats: async () => rows.map((row) => ({ ...row, capabilities: [] })) },
});

const parkedOf = (consumers: readonly string[], asked: number[] = []) => ({
  consumers: {
    parkedStreams: async (limit: number) => {
      asked.push(limit);
      return consumers.map((consumer) => ({ consumer }));
    },
  },
});

describe('the work doctor reads of the namespaces', () => {
  test('dead letters: per namespace and queue, summed over capability sets; queues without a dead job are left out', async () => {
    const reader = workReaderOf(
      [
        sourceOf(
          'main/library',
          statsOf([
            { queue: 'sms', dead: 1 },
            { queue: 'push', dead: 0 },
            { queue: 'mail', dead: 2 },
            { queue: 'mail', dead: 3 },
          ]),
        ),
        sourceOf('archive/shop', statsOf([{ queue: 'push', dead: 0 }])),
      ],
      () => now,
    );
    expect(await reader.deadLetters()).toEqual([
      { namespace: 'main/library', queue: 'mail', dead: 5 },
      { namespace: 'main/library', queue: 'sms', dead: 1 },
    ]);
  });

  test('parked streams: counted per namespace and consumer, more when a namespace answers more than the bound', async () => {
    const { pageSize } = doctorReadBounds;
    const billing = Array.from({ length: pageSize - 200 }, () => 'billing');
    const mail = Array.from({ length: 201 }, () => 'mail');
    const asked: number[] = [];
    const over = sourceOf('main/library', parkedOf([...billing, ...mail], asked));
    const exact = sourceOf('archive/shop', parkedOf(Array.from({ length: pageSize }, () => 'sms')));
    expect(await workReaderOf([over, exact], () => now).parkedStreams()).toEqual({
      counts: [
        { namespace: 'main/library', consumer: 'billing', streams: pageSize - 200 },
        { namespace: 'main/library', consumer: 'mail', streams: 200 },
        { namespace: 'archive/shop', consumer: 'sms', streams: pageSize },
      ],
      more: true,
    });
    expect(asked).toEqual([pageSize + 1]);
    expect(await workReaderOf([exact], () => now).parkedStreams()).toEqual({
      counts: [{ namespace: 'archive/shop', consumer: 'sms', streams: pageSize }],
      more: false,
    });
  });

  test('consumer leases: how long ago each ran out, negative while held', async () => {
    const leases = [
      { consumer: 'mail', owner: 'a', expiresAt: now.subtract({ seconds: 45 }) },
      { consumer: 'billing', owner: 'b', expiresAt: now.add({ seconds: 10 }) },
    ];
    const reader = workReaderOf(
      [sourceOf('main/library', { consumers: { leases: async () => leases } })],
      () => now,
    );
    expect(await reader.consumerLeases()).toEqual([
      { namespace: 'main/library', consumer: 'mail', expiredForMs: 45_000 },
      { namespace: 'main/library', consumer: 'billing', expiredForMs: -10_000 },
    ]);
  });

  test('a failing read names its namespace', async () => {
    const failing: WorkSource = {
      label: 'main/library',
      source: { read: () => Promise.reject(new Error('the read timed out')) },
    };
    const reader = workReaderOf([sourceOf('archive/shop', statsOf([])), failing], () => now);
    await expect(reader.deadLetters()).rejects.toThrow('main/library: the read timed out');
  });

  test('each read is its own read-only namespace-scope unit with the reason doctor, bounded by the deadline', async () => {
    const opened: unknown[] = [];
    const namespace = { id: 'main/library' } as unknown as NamespaceRef;
    const adapter = {
      unit: async (
        given: unknown,
        level: unknown,
        fn: (unit: unknown) => Promise<unknown>,
        options: unknown,
      ) => {
        opened.push({ given, level, options });
        return fn('the unit');
      },
    } as unknown as DataAdapter;
    const fake = createFakeHost();
    const source = namespaceSourceOf(adapter, namespace, fake.host.schedule);
    expect(await source.read(async (unit) => unit)).toBe('the unit');
    expect(opened).toEqual([
      {
        given: namespace,
        level: { level: 'namespace', reason: 'doctor' },
        options: { readOnly: true, timeoutMs: doctorReadBounds.unitTimeoutMs },
      },
    ]);
    const silent = { unit: () => new Promise<never>(() => undefined) } as unknown as DataAdapter;
    const waiting = namespaceSourceOf(silent, namespace, fake.host.schedule).read(
      async () => 'never',
    );
    const timer = fake.timers.find((one) => !one.cancelled);
    expect(timer?.milliseconds).toBe(doctorReadBounds.deadlineMs);
    timer?.fire();
    await expect(waiting).rejects.toThrow('no answer within the bound');
  });
});
