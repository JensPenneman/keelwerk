import type { RuleEntry } from '@keelwerk/core';
import { expect, test } from 'vitest';
import { addBooks, commandKit, rules, withCommand } from './support/command-kit.ts';
import { ada, call } from './support/invoker-kit.ts';

test("the rows a generated get returns are planned without the call's input", async () => {
  const hidden: RuleEntry = {
    id: 'library.book.hiddenWhenArchivedAsked',
    module: 'library',
    effect: 'deny',
    subject: { module: 'library', entity: 'book' },
    actions: ['read'],
    when: (_context, input) =>
      (input as { includeArchived?: unknown } | undefined)?.includeArchived === true,
    where: () => ({ title: 'Book 1' }),
    reason: 'Book 1 is hidden from a read that asks for archived rows.',
    disabled: false,
  };
  const { registry } = withCommand(
    'idle',
    function* () {
      yield* [];
      return [];
    } as never,
    'library.addBook',
    {},
    new Map([...rules, [hidden.id, hidden]]),
  );
  const { adapter, invoker } = commandKit({ registry });
  const ids = await addBooks(adapter, 2);
  const titles = async (input: object) => {
    const out = await invoker.invoke(call('library.book.get', input, { carrier: ada }));
    const { list = [] } = (out.ok ? out.value : {}) as { list?: readonly { title?: unknown }[] };
    return list.map((row) => row.title).sort();
  };
  expect(await titles({ ids, includeArchived: true })).toEqual(['Book 1', 'Book 2']);
  expect(await titles({ ids })).toEqual(['Book 1', 'Book 2']);
});
