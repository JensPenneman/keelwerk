import type { StoredEvent } from '@keelwerk/core';
import { consumers } from '@keelwerk/events';
import { createLocalClient, startTestRuntime, testPrincipal } from '@keelwerk/testing';
import { libraryApp } from '@keelwerk/testing/fixtures';
import { afterAll, describe, expect, test } from 'vitest';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testOperator } from '../../src/harness/test-operator.ts';
import { call, callWithId, local } from './support/core-actions-kit.ts';
import { firstCommandId } from './support/queue-pauses-kit.ts';

const consumer = 'test.unpark-probe';

interface Parked {
  readonly consumer: string;
  readonly namespace: string;
  readonly scopeId: string;
  readonly streamType: string;
  readonly streamId: string;
  readonly from: string;
  readonly attempts: number;
  readonly error: string;
}

describe.each(['memory', 'pglite'] as const)(
  'core.consumerList and core.unparkStream on %s',
  (adapter) => {
    let failing = true;
    const delivered: StoredEvent[] = [];
    const worker = consumers({
      consumers: [
        {
          id: consumer,
          selector: { streamTypes: ['library.book'] },
          start: 'beginning',
          maxAttempts: 1,
          consume: async (events) => {
            if (failing) throw new Error('the consumer fails');
            delivered.push(...events);
          },
        },
      ],
    });
    const started = startTestRuntime(libraryApp, {
      adapter,
      eventWorkers: [worker],
      tenants: ['acme'],
    });
    afterAll(async () => {
      await (await started).stop();
    });
    let count = 0;

    /**
     * Fails the consumer, adds a book, waits for the consumer to park its stream and answers that
     * stream's row, whatever streams earlier cases left parked.
     */
    async function park(): Promise<Parked> {
      const runtime = await started;
      failing = true;
      count += 1;
      const before = new Set((await listed()).parked.map((row) => row.streamId));
      await createLocalClient(runtime, { principal: testPrincipal('ada') })
        .as({ tenant: 'acme' })
        .invoke('library.addBook', { title: `Book ${count}`, isbn: `isbn-${count}` });
      await worker.settled();
      const fresh = (await listed()).parked.filter((row) => !before.has(row.streamId));
      expect(fresh).toHaveLength(1);
      return fresh[0] as Parked;
    }

    async function listed() {
      const answered = await call((await started).invoker, local, 'core.consumerList');
      if (!answered.ok) throw answered.error;
      return answered.value as {
        items: { consumer: string; namespace: string; leaseOwner: string }[];
        parked: Parked[];
      };
    }

    const reference = ({ consumer: name, namespace, scopeId, streamType, streamId }: Parked) => ({
      consumer: name,
      namespace,
      scopeId,
      streamType,
      streamId,
    });

    test('core.consumerList lists the lease of the running consumer and the stream it parked, with the error code', async () => {
      const parked = await park();
      const answered = await listed();
      expect(answered.items.length).toBeGreaterThan(0);
      expect(answered.items.every((item) => item.leaseOwner !== '')).toBe(true);
      expect(answered.items.every((item) => item.consumer === consumer)).toBe(true);
      expect(answered.items.map((item) => item.namespace)).toContain((await started).namespace.id);
      expect(parked).toMatchObject({
        consumer,
        scopeId: (await started).tenants.acme.id,
        attempts: 1,
        error: 'core.internal',
      });
    });

    test('a user and a tenant operator are refused for both actions, and the stream stays parked', async () => {
      const { invoker, tenants } = await started;
      const parked = await park();
      const before = await listed();
      const user = testCarrier(tenants.acme, { subject: 'bea', roles: [], claims: {} });
      const tenantOperator = testCarrier(tenants.acme, testOperator('olive'));
      for (const carrier of [user, tenantOperator]) {
        for (const [action, input] of [
          ['core.consumerList', {}],
          ['core.unparkStream', reference(parked)],
        ] as const) {
          expect(await call(invoker, carrier, action, input)).toMatchObject({
            ok: false,
            error: { kind: 'forbidden', code: 'core.forbidden' },
          });
        }
      }
      expect((await listed()).parked).toEqual(before.parked);
    });

    test('core.unparkStream for a consumer this process does not run is not_found', async () => {
      const { invoker } = await started;
      const parked = await park();
      expect(
        await call(invoker, local, 'core.unparkStream', {
          ...reference(parked),
          consumer: 'test.other',
        }),
      ).toMatchObject({ ok: false, error: { kind: 'not_found', code: 'core.not_found' } });
    });

    test('core.unparkStream replays the stream, answers the position it was parked at, and a second call answers null', async () => {
      const { invoker } = await started;
      const first = await park();
      failing = false;
      const input = reference(first);
      expect(await call(invoker, local, 'core.unparkStream', input)).toMatchObject({
        ok: true,
        value: { replayedFrom: first.from },
      });
      await worker.settled();
      expect(delivered.map((event) => event.stream.id)).toContain(first.streamId);
      expect(await call(invoker, local, 'core.unparkStream', input)).toMatchObject({
        ok: true,
        value: { replayedFrom: null },
      });
    });

    test('a second call with the same command id answers the first answer and replays nothing', async () => {
      const { invoker } = await started;
      const first = await park();
      failing = false;
      const input = reference(first);
      const answered = await callWithId(invoker, 'core.unparkStream', input, firstCommandId);
      expect(answered).toMatchObject({ ok: true, value: { replayedFrom: first.from } });
      await worker.settled();
      const seen = delivered.length;
      expect(await callWithId(invoker, 'core.unparkStream', input, firstCommandId)).toMatchObject({
        ok: true,
        replayed: true,
        value: { replayedFrom: first.from },
      });
      await worker.settled();
      expect(delivered).toHaveLength(seen);
    });
  },
);

describe('core.unparkStream without a consumers worker', () => {
  test('a process without a consumers worker answers unavailable', async () => {
    const runtime = await startTestRuntime(libraryApp, { tenants: ['acme'] });
    try {
      expect(
        await call(runtime.invoker, local, 'core.unparkStream', {
          consumer,
          namespace: runtime.namespace.id,
          scopeId: runtime.tenants.acme.id,
          streamType: 'library.book',
          streamId: '00000000-0000-7000-8000-000000000a01',
        }),
      ).toMatchObject({ ok: false, error: { kind: 'unavailable', code: 'core.unavailable' } });
    } finally {
      await runtime.stop();
    }
  });
});
