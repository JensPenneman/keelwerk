import { expect, test } from 'vitest';
import { user } from '../../test/invoker/invoker-kit.ts';
import { registry, setup } from '../../test/invoker/live-kernel-kit.ts';
import type { WatchInput } from '../live/watch-input.ts';
import type { Registry } from '../registry/registry.ts';
import type { RuleEntry } from '../registry/rule-entry.ts';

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
