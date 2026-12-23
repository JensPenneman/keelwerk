import { expect, test } from 'vitest';
import type { Registry } from '../registry/registry.ts';
import type { Receipt } from '../storage/receipt.ts';
import type { Unit } from '../storage/unit.ts';
import { failJobReceipt } from './fail-job-receipt.ts';

const principal = { resolver: 'conf', principalId: 'p1' };
/** An action whose idempotency window is an hour, not the default day. */
const registry = {
  actions: new Map([['shop.charge', { idempotencyWindowMs: 3_600_000 }]]),
} as unknown as Registry;
const writer = { build: { id: 'b', revision: 1 }, hybridClock: { tick: () => ({}) } } as never;

test("a job's failed receipt expires the action's own window after the given time", async () => {
  const expiries: (Temporal.Instant | undefined)[] = [];
  const unit = {
    receipts: {
      get: async () =>
        ({
          commandId: 'c1',
          action: 'shop.charge',
          status: 'accepted',
          principal,
        }) as unknown as Receipt,
      complete: async (_commandId: string, _outcome: unknown, expiresAt?: Temporal.Instant) => {
        expiries.push(expiresAt);
      },
    },
  } as unknown as Unit;
  await failJobReceipt(
    unit,
    { registry, writer, now: Temporal.Instant.from('2026-11-12T09:00:00Z') },
    {
      scope: { level: 'deployment' },
      principal,
      causation: { commandId: 'c1' },
      action: 'shop.charge',
      commandId: 'c1',
    },
    {
      error: {
        kind: 'unavailable',
        code: 'core.job_discarded',
        message: 'm',
        retryable: false,
        requestId: '',
      },
      actor: { kind: 'system', id: null, via: 'core.runtime' },
    },
  );
  expect(expiries.map(String)).toEqual(['2026-11-12T10:00:00Z']);
});
