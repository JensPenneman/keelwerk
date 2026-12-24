import type { RuleEntry } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { addBooks, commandKit, snapshot, withCommand } from './support/command-kit.ts';
import { ada, call } from './support/invoker-kit.ts';

const fixers: RuleEntry = {
  id: 'library.book.fixers',
  module: 'library',
  effect: 'allow',
  subject: { module: 'library', entity: 'book' },
  actions: ['update'],
  principal: 'user',
  when: (_context, input) =>
    (input as { patch?: { title?: unknown } } | undefined)?.patch?.title === 'Fixed',
  disabled: false,
};

describe("a rule's when sees the call's input at the gate, the target and the written row", () => {
  test('an update its when admits is found, written and judged under the same input', async () => {
    const { registry } = withCommand(
      'idle',
      function* () {
        yield* [];
        return [];
      } as never,
      'library.addBook',
      {},
      new Map([[fixers.id, fixers]]),
    );
    const { adapter, invoker } = commandKit({ registry });
    const [id] = await addBooks(adapter, 1);
    const other = { id, patch: { title: 'Other' } };
    const refused = await invoker.invoke(call('library.book.update', other, { carrier: ada }));
    const fixed = { id, patch: { title: 'Fixed' } };
    const done = await invoker.invoke(call('library.book.update', fixed, { carrier: ada }));
    const { books } = await snapshot(adapter, id);
    expect({ refused: refused.ok, done: done.ok, title: books[0]?.title }).toEqual({
      refused: false,
      done: true,
      title: 'Fixed',
    });
  });
});
