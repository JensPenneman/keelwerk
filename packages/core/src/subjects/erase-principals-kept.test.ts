import { expect, test } from 'vitest';
import { commandQueue } from '../effects/command-queue.ts';
import { timerQueue } from '../effects/timer-queue.ts';
import type { Registry } from '../registry/registry.ts';
import type { Unit } from '../storage/unit.ts';
import { erasePrincipals } from './erase-principals.ts';

test('each chunk reads the jobs its purge kept right after the purge, in the command and the timer queue', async () => {
  const calls: string[] = [];
  const unit = {
    jobs: {
      purgeForPrincipals: async (ids: readonly string[], queues: readonly string[]) => {
        calls.push(`purge ${ids.join(',')} ${queues.join(',')}`);
        return [];
      },
      keptForPrincipals: async (ids: readonly string[], queues: readonly string[]) => {
        calls.push(`kept ${ids.join(',')} ${queues.join(',')}`);
        return [];
      },
    },
    keys: { liveValueKeys: async () => [] },
  } as unknown as Unit;
  const registry = { entities: new Map(), actions: new Map() } as unknown as Registry;
  await erasePrincipals(unit, registry, ['p1', 'p2']);
  expect(calls).toEqual([
    `purge p1,p2 ${commandQueue},${timerQueue}`,
    `kept p1,p2 ${commandQueue},${timerQueue}`,
  ]);
});
