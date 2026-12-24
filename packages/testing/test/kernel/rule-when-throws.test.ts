import type { RuleEntry } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { addBooks, commandKit, snapshot, withCommand } from './support/command-kit.ts';
import { ada, call } from './support/invoker-kit.ts';

const book = { module: 'library', entity: 'book' };
const writers: RuleEntry = {
  id: 'library.book.writers',
  module: 'library',
  effect: 'allow',
  subject: book,
  actions: ['write'],
  principal: 'user',
  disabled: false,
};

/** A deny over `update` whose `when` throws for a patch that names `Boom`, where `at` says. */
const boom = (at: (stack: string) => boolean): RuleEntry => ({
  id: 'library.book.boom',
  module: 'library',
  effect: 'deny',
  subject: book,
  actions: ['update'],
  when: (_context, input) => {
    const title = (input as { patch?: { title?: unknown } } | undefined)?.patch?.title;
    if (title === 'Boom' && at(new Error('where').stack ?? '')) {
      throw new Error('a detail of the rule');
    }
    return false;
  },
  reason: 'Boom.',
  disabled: false,
});

/** Two books under `rules`; the handler of the added command writes nothing. */
async function twoBooksWith(rules: readonly RuleEntry[]) {
  const idle = function* () {
    yield* [];
    return [];
  } as never;
  const { registry } = withCommand(
    'idle',
    idle,
    'library.addBook',
    {},
    new Map(rules.map((rule) => [rule.id, rule] as const)),
  );
  const { adapter, invoker } = commandKit({ registry });
  const [a = '', b = ''] = await addBooks(adapter, 2);
  const invoke = (action: string, input: unknown) =>
    invoker.invoke(call(action, input, { carrier: ada }));
  const titles = async () => (await snapshot(adapter)).books.map((row) => row.title).sort();
  const boomAndFine = {
    update: [
      { id: a, patch: { title: 'Boom' } },
      { id: b, patch: { title: 'Fine' } },
    ],
  };
  return { a, invoke, titles, boomAndFine };
}

describe('a when that throws while a call is judged gives core.internal', () => {
  test('at the gate it ends a single call, and at an item of set it fails that item alone', async () => {
    const { a, invoke, titles, boomAndFine } = await twoBooksWith([writers, boom(() => true)]);
    const single = await invoke('library.book.update', { id: a, patch: { title: 'Boom' } });
    const out = await invoke('library.book.set', boomAndFine);
    const { failed = [] } = (out.ok ? out.value : {}) as {
      failed?: readonly { operation: string; id?: string; code: string }[];
    };
    expect({
      single: single.ok ? 'ok' : single.error.code,
      failed: failed.map((item) => [item.operation, item.id === a, item.code]),
      titles: await titles(),
    }).toEqual({
      single: 'core.internal',
      failed: [['update', true, 'core.internal']],
      titles: ['Book 1', 'Fine'],
    });
  });

  test('where the rows a set wrote are judged it ends the call, and no row is stored', async () => {
    const { invoke, titles, boomAndFine } = await twoBooksWith([
      writers,
      boom((stack) => stack.includes('checkWrittenItems')),
    ]);
    const out = await invoke('library.book.set', boomAndFine);
    expect({ answer: out.ok ? 'ok' : out.error.code, titles: await titles() }).toEqual({
      answer: 'core.internal',
      titles: ['Book 1', 'Book 2'],
    });
  });
});
