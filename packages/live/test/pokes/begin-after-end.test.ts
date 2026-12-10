import type { InvocationSession, LiveKernel, LivePokesView } from '@keelwerk/core';
import { describe, expect, test, vi } from 'vitest';
import type { LiveSourceHub } from '../../src/hub/live-source-hub.ts';
import type { ReaderListener } from '../../src/hub/reader-listener.ts';
import { resolveHubLimits } from '../../src/hub/resolve-hub-limits.ts';
import type { ScopeReaders } from '../../src/hub/scope-readers.ts';
import type { PokesJoinObserver } from '../../src/pokes/create-pokes-source.ts';
import { createPokesSource } from '../../src/pokes/create-pokes-source.ts';

vi.mock('@keelwerk/core', async (original) => {
  const real = await original<typeof import('@keelwerk/core')>();
  return {
    ...real,
    liveKernelOf: () => ({}) as LiveKernel,
    livePokesViewOf: async () => ({ key: 'pokes' }) as unknown as LivePokesView,
  };
});

/** What the join of a pokes subscription decided. */
type PokesJoin = Parameters<PokesJoinObserver>[1];

describe('a pokes stream that ends before its reader joins', () => {
  test('a stream ended before its join resolves is not set live and delivers nothing', async () => {
    let reader: ReaderListener | undefined;
    let attach!: () => void;
    const attached = new Promise<void>((resolve) => {
      attach = resolve;
    });
    const readers: ScopeReaders = {
      attach: (_kernel, listener) => {
        reader = listener;
        attach();
        return () => undefined;
      },
    };
    const hub: LiveSourceHub = {
      limits: resolveHubLimits({}),
      register: () => () => undefined,
      revalidate: async () => undefined,
    };
    let joinDecided!: (join: PokesJoin) => void;
    const decided = new Promise<PokesJoin>((resolve) => {
      joinDecided = resolve;
    });
    const observe = (_session: InvocationSession, join: PokesJoin) => joinDecided(join);
    const iterator = createPokesSource(
      readers,
      hub,
      observe,
    )({} as InvocationSession)[Symbol.asyncIterator]();
    const waiting = iterator.next();
    await attached;
    await iterator.return?.();
    reader?.join(5n);
    expect(await decided).toBe('ended');
    expect(await waiting).toEqual({ done: true, value: undefined });
    expect(await iterator.next()).toEqual({ done: true, value: undefined });
  });
});
