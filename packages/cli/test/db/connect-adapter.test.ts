import type { DataAdapter, DataAdapterFactory } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { connectAdapter } from '../../src/db/connect-adapter.ts';
import { createFakeHost } from '../support/fake-host.ts';

/**
 * Connects an adapter whose connect settles when `connected` resolves, past the deadline, and
 * records its calls; as the postgres adapter's, a close before the connect has settled closes nothing.
 */
async function connectPastDeadline(connected: Promise<void>, failing: boolean) {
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
    close: async () => {
      calls.push(open ? 'closed' : 'close-before-connect');
      open = false;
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
  await expect(connecting).rejects.toMatchObject({
    outcome: { code: 'cli.placement_unreachable' },
  });
  return { calls, isOpen: () => open };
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
});
