import { expect, test } from 'vitest';
import { user } from '../../test/invoker/invoker-kit.ts';
import { deniedRegistry, registry, setup, tenant } from '../../test/invoker/live-kernel-kit.ts';
import type { WatchInput } from '../live/watch-input.ts';
import type { Registry } from '../registry/registry.ts';
import type { RuleEntry } from '../registry/rule-entry.ts';
import { chooseLivePlan } from './choose-live-plan.ts';

test("a rule's when receives the watch input in the plan of the view", async () => {
  const closing: RuleEntry = {
    id: 'app.noArchive',
    module: 'accounts',
    effect: 'deny',
    subject: { module: 'accounts', entity: 'profile' },
    actions: ['read'],
    when: (_context, input) =>
      (input as { includeArchived?: unknown } | undefined)?.includeArchived === true,
    reason: 'The archive is closed.',
    disabled: false,
  };
  const answers = async (served: Registry, input: WatchInput<unknown>) => {
    const { open, kernelOf } = setup({}, served);
    const session = open(user('ada'));
    const view = await kernelOf(session).view(session, input);
    const unit = (await kernelOf(session).read(async (one) => one, { timeoutMs: 1000 })) as never;
    return view.inPlan(unit, [{ id: 'p0' }, { id: 'p1' }]);
  };
  const closed = { ...registry, rules: new Map([...registry.rules, [closing.id, closing]]) };
  const shown = await answers(registry, { includeArchived: true });
  expect(shown).toContain(true);
  expect(await answers(closed, {})).toEqual(shown);
  expect(await answers(closed, { includeArchived: true })).toEqual([false, false]);
});

test("a custom live source hands a rule's when the watch input it is made of", async () => {
  const sessions = {
    module: 'auth',
    subject: { module: 'auth', entity: 'session' },
    actions: ['read'],
    disabled: false,
  } as const;
  const opening: RuleEntry = { ...sessions, id: 'app.follow', effect: 'allow' };
  // Holds for the watch input of the source alone: the subscription's own input is empty.
  const closing: RuleEntry = {
    ...sessions,
    id: 'app.noFollow',
    effect: 'deny',
    when: (_context, input) =>
      (input as { filter?: { subject?: unknown } } | undefined)?.filter?.subject === 'ada',
    reason: 'The sessions are closed.',
  };
  // The registry with the live contract mounts the subscription; its own deny is over another transport.
  const answers = async (served: Registry) => {
    const { open, kernelOf } = setup({}, served);
    const session = open(user('ada'));
    const { plan } = chooseLivePlan({
      registry: served,
      action: served.actions.get('auth.sessionEvents'),
      principal: session.principal,
      scope: tenant,
      config: () => undefined,
      value: {},
      after: undefined,
    } as unknown as Parameters<typeof chooseLivePlan>[0]);
    if (plan.kind !== undefined) throw new Error('the source follows an entity');
    const kernel = kernelOf(session, plan.entity, 'test');
    const view = await kernel.view(session, plan.input);
    const unit = (await kernel.read(async (one) => one, { timeoutMs: 1000 })) as never;
    return view.inPlan(unit, [{ id: 's0', subject: 'ada' }]);
  };
  const withRules = (...added: RuleEntry[]) => ({
    ...deniedRegistry,
    rules: new Map([...deniedRegistry.rules, ...added.map((one) => [one.id, one] as const)]),
  });
  expect(await answers(withRules(opening))).toEqual([true]);
  expect(await answers(withRules(opening, closing))).toEqual([false]);
});
