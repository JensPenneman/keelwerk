import type { RuleEntry } from '@keelwerk/core';
import { defineApp } from '@keelwerk/core';
import { startTestRuntime, testCarrier, testPrincipal } from '@keelwerk/testing';
import { expect, test, vi } from 'vitest';
import { followerOf, joinWatch } from '../support/follow-pokes.ts';
import { pokesNaming } from '../support/poke-frames.ts';
import { ownedEntries } from './support/ledger-module.ts';

vi.setConfig({ testTimeout: 60_000 });

const writer = testPrincipal('w', { claims: { seed: true } });
const ada = testPrincipal('ada');

/** A deny for every user, bound to the transport `x`. */
const denyOverX: RuleEntry = {
  id: 'ledger.noUserOver.x',
  module: 'ledger',
  effect: 'deny',
  principal: 'user',
  subject: { transports: ['x'] },
  actions: ['*'],
  reason: 'Not over x.',
  disabled: false,
};

test('the pokes of a subscription over y name the entries of the caller, with a deny bound to x', async () => {
  const joins = joinWatch();
  const base = defineApp({ id: 'ledgerapp', modules: [joins.live, ownedEntries] });
  const runtime = await startTestRuntime(
    {
      ...base,
      registry: {
        ...base.registry,
        rules: new Map([...base.registry.rules, [denyOverX.id, denyOverX]]),
      },
    },
    { tenants: ['acme'] },
  );
  try {
    const { acme } = runtime.tenants;
    const followed = await joins.followPokes(followerOf(acme, ada), () =>
      runtime.invoker.subscribe<unknown, unknown>({
        action: 'live.pokes',
        input: {},
        carrier: { ...testCarrier(acme, ada), transport: 'y' },
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
      }),
    );
    try {
      const written = await runtime.invoker.invoke({
        action: 'ledger.entry.create',
        input: { owner: 'ada', amount: 1 },
        carrier: { ...testCarrier(acme, writer), transport: 'y' },
        requestId: crypto.randomUUID(),
        signal: new AbortController().signal,
        commandId: crypto.randomUUID(),
      });
      expect(written.ok).toBe(true);
      await followed.until((frames) => pokesNaming(frames, 'ledger.entry').length > 0);
      expect(pokesNaming(followed.frames, 'ledger.entry')).toHaveLength(1);
    } finally {
      await followed.stop();
    }
  } finally {
    await runtime.stop();
  }
});
