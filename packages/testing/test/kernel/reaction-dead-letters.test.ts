import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { call, local } from './support/core-actions-kit.ts';
import { loopApp } from './support/loop-module.ts';
import { bootReactions, type ReactionsKit, tenantEventsOf } from './support/reactions-kit.ts';

interface Listed {
  readonly id: string;
  readonly runs: string;
  readonly lineage: unknown;
  readonly error: unknown;
}

const bound = { code: 'core.depth_bound', kind: 'internal' };
// Each case boots its own runtime and starts its own loop: none reads what another left.
let kit: ReactionsKit;
beforeEach(async () => {
  kit = await bootReactions({ app: loopApp, maxDepth: 1, operators: true });
});
afterEach(() => kit.stop());

/** The dead letters of the reactions queue in the app namespace, by the reaction they run. */
async function deadReactions(): Promise<readonly Listed[]> {
  const outcome = await call(kit.runtime.invoker, local, 'core.jobList', {
    queue: 'reactions',
    namespace: kit.runtime.namespace.id,
  });
  if (!outcome.ok) throw outcome.error;
  return (outcome.value.items as readonly Listed[]).toSorted((a, b) =>
    a.runs.localeCompare(b.runs),
  );
}

const beats = async () =>
  (await tenantEventsOf(kit, 'acme')).filter((event) => event.type === 'loop.beat.created');
const lineageOf = (event: object) => (event as { lineage?: unknown }).lineage;
/** Starts the loop and lets its reactions run to the bound; answers its one beat. */
async function started() {
  expect((await kit.call('acme', 'loop.start', { via: 'write' })).ok).toBe(true);
  await kit.settle();
  const [start, ...others] = await beats();
  if (start === undefined) throw new Error('the loop wrote no beat');
  expect(others).toEqual([]);
  return start;
}

describe('a reaction buried at the depth bound (7.7) and its replay', () => {
  test('a reaction refused at the bound is listed dead with core.depth_bound and its lineage', async () => {
    const start = await started();
    // The start beat's reaction runs at depth 1; the two reactions to its pulse would run at 2.
    const lineage = { depth: 2, origin: start.eventId };
    expect(await deadReactions()).toMatchObject([
      { runs: 'loop.cycle', lineage, error: bound },
      { runs: 'loop.toBeat', lineage, error: bound },
    ]);
  });

  test('its replay runs the reaction once, and the reactions of its own events meet the bound and are buried', async () => {
    const start = await started();
    const buried = (await deadReactions()).find((letter) => letter.runs === 'loop.toBeat');
    if (buried === undefined) throw new Error('loop.toBeat is not buried');
    expect(
      await call(kit.runtime.invoker, local, 'core.replayJob', {
        id: buried.id,
        namespace: kit.runtime.namespace.id,
      }),
    ).toMatchObject({ ok: true, value: { replayed: true } });
    await kit.settle();
    const after = await beats();
    expect(after.map(lineageOf)).toEqual([undefined, { depth: 2, origin: start.eventId }]);
    expect(await deadReactions()).toMatchObject([
      { runs: 'loop.cycle', lineage: { depth: 2, origin: start.eventId }, error: bound },
      { runs: 'loop.toPulse', lineage: { depth: 3, origin: start.eventId }, error: bound },
    ]);
  });
});
