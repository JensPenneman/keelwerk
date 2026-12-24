import process from 'node:process';
import type { DataAdapter, DataAdapterFactory } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { connectAdapter } from '../../src/db/connect-adapter.ts';
import { createFakeHost } from '../support/fake-host.ts';

/**
 * Connects an adapter whose connect settles when `connected` resolves, past the deadline, and
 * records its calls; as the postgres adapter's, a close before the connect has settled closes nothing.
 */
async function connectPastDeadline(
  connected: Promise<void>,
  failing: boolean,
  closeFails?: 'throws' | 'rejects',
) {
  const calls: string[] = [];
  let open = false;
  const adapter = {
    connect: async () => {
      await connected;
      if (failing) throw new Error('refused');
      open = true;
      calls.push('connected');
      return {};
    },
    close: () => {
      const late = open;
      calls.push(late ? 'closed' : 'close-before-connect');
      open = false;
      if (late && closeFails === 'throws') throw new Error('the pool did not end');
      return late && closeFails === 'rejects'
        ? Promise.reject(new Error('the pool did not end'))
        : Promise.resolve();
    },
  } as unknown as DataAdapter;
  const factory = { id: 'fake', dialect: 'postgres', create: () => adapter };
  const fake = createFakeHost();
  const connecting = connectAdapter(
    'main',
    factory as unknown as DataAdapterFactory,
    {} as never,
    {} as never,
    fake.host.schedule,
  );
  fake.timers[0]?.fire();
  const answer = await connecting.then(
    () => undefined,
    (error: unknown) => error,
  );
  expect(answer).toMatchObject({ outcome: { code: 'cli.placement_unreachable' } });
  return { calls, answer, isOpen: () => open };
}

const turn = () => new Promise<void>((resolve) => setImmediate(resolve));

describe('connecting the adapter of a placement', () => {
  test('a connect that settles after the deadline is closed once it has settled', async () => {
    const connected = Promise.withResolvers<void>();
    const late = await connectPastDeadline(connected.promise, false);
    expect(late.calls).toEqual(['close-before-connect']);
    connected.resolve();
    await turn();
    expect(late.calls).toEqual(['close-before-connect', 'connected', 'closed']);
    expect(late.isOpen()).toBe(false);
  });

  test('a connect that fails after the deadline is closed once, and its failure is no unhandled rejection', async () => {
    const connected = Promise.withResolvers<void>();
    const late = await connectPastDeadline(connected.promise, true);
    connected.resolve();
    await turn();
    expect(late.calls).toEqual(['close-before-connect']);
  });

  test.each(['throws', 'rejects'] as const)(
    'a close that %s once the late connect has settled stays contained and the answer is that of a close that succeeds',
    async (closeFails) => {
      const unhandled: unknown[] = [];
      const record = (reason: unknown) => unhandled.push(reason);
      process.on('unhandledRejection', record);
      try {
        const runs: { calls: string[]; answer: unknown }[] = [];
        for (const mode of [undefined, closeFails]) {
          const connected = Promise.withResolvers<void>();
          const late = await connectPastDeadline(connected.promise, false, mode);
          connected.resolve();
          await turn();
          await turn();
          runs.push({ calls: late.calls, answer: late.answer });
        }
        expect(runs[0]?.calls).toEqual(['close-before-connect', 'connected', 'closed']);
        expect(unhandled).toEqual([]);
        expect(runs[1]).toEqual(runs[0]);
      } finally {
        process.off('unhandledRejection', record);
      }
    },
  );
});
