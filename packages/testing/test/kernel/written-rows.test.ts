import type { RuleEntry } from '@keelwerk/core';
import { field, shape } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import {
  addBooks,
  commandKit,
  rules,
  snapshot,
  type WriteContext,
  withCommand,
} from './support/command-kit.ts';
import { ada, call } from './support/invoker-kit.ts';

const subject = { module: 'library', entity: 'book' } as const;

describe('the rows a command writes of its own entity, through the invoker', () => {
  test('a deny over a command without a target binds the stored row it changes', async () => {
    const added: readonly RuleEntry[] = [
      {
        id: 'library.book.stampers',
        module: 'library',
        effect: 'allow',
        subject,
        actions: ['stamp'],
        principal: 'user',
        disabled: false,
      },
      {
        id: 'library.book.firstStays',
        module: 'library',
        effect: 'deny',
        subject,
        actions: ['stamp'],
        where: () => ({ title: 'Book 1' }),
        reason: 'Book 1 stays as it is.',
        disabled: false,
      },
    ];
    const probe = withCommand(
      'stamp',
      function* (input: { bookId: string }, ctx: WriteContext) {
        const row = yield* ctx.load.library.book.byId(input.bookId);
        return [ctx.write.library.book.update(row, { title: 'Stamped' })];
      } as never,
      'library.addBook',
      {
        ref: 'library.book.stamp',
        entity: 'library.book',
        instance: false,
        auth: 'policy',
        principal: ['user'],
        input: shape({ bookId: field.string() }),
      },
      new Map([...rules, ...added.map((rule) => [rule.id, rule] as const)]),
    );
    const { adapter, invoker } = commandKit({ registry: probe.registry });
    const [id] = await addBooks(adapter, 1);
    const outcome = await invoker.invoke(call(probe.ref, { bookId: id }, { carrier: ada }));
    const { books } = await snapshot(adapter, id);
    expect({ ok: outcome.ok, title: books[0]?.title }).toEqual({ ok: false, title: 'Book 1' });
  });
});
