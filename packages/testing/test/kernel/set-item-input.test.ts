import {
  defineApp,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  type RuleEntry,
  relation,
} from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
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
const titleOf = (input: unknown) => (input as { title?: unknown } | undefined)?.title;
const patchTitleOf = (input: unknown) =>
  (input as { patch?: { title?: unknown } } | undefined)?.patch?.title;

/** A deny over `update` whose when reads the patch, shaped by `over`. */
const locked = (over: Partial<RuleEntry> = {}): RuleEntry => ({
  id: 'library.book.locked',
  module: 'library',
  effect: 'deny',
  subject: book,
  actions: ['update'],
  when: (_context, input) => patchTitleOf(input) === 'Locked',
  reason: 'Locked.',
  disabled: false,
  ...over,
});

type SetResult = { readonly failed: readonly { operation: string; id?: string; code: string }[] };

/**
 * One book, then the single action and the same input as an item of `set`: both answers, then the
 * book's title.
 */
async function singleAndSet(rule: RuleEntry, single: string, input: object) {
  const { registry } = withCommand(
    'idle',
    function* () {
      yield* [];
      return [];
    } as never,
    'library.addBook',
    {},
    new Map([
      [writers.id, writers],
      [rule.id, rule],
    ]),
  );
  const { adapter, invoker } = commandKit({ registry });
  const [id = ''] = await addBooks(adapter, 1);
  const answer = async (action: string, value: unknown) => {
    const outcome = await invoker.invoke(call(action, value, { carrier: ada }));
    if (!outcome.ok) return outcome.error.code;
    const { failed } = (outcome.value ?? {}) as Partial<SetResult>;
    return failed === undefined ? 'ok' : failed.map((entry) => `${entry.operation} ${entry.code}`);
  };
  const withId = (value: object) => (single === 'create' ? value : { id, ...value });
  const alone = await answer(`library.book.${single}`, withId(input));
  const batch = await answer('library.book.set', { [single]: [withId(input)] });
  const { books } = await snapshot(adapter, id);
  return { alone, batch, title: books[0]?.title };
}

describe("a set's item is judged under its own input, as the single action it stands for", () => {
  test('a deny whose when reads the patch ends the gate of the update item it names', async () => {
    const patch = { patch: { title: 'Locked' } };
    expect(await singleAndSet(locked(), 'update', patch)).toEqual({
      alone: 'core.forbidden',
      batch: ['update core.forbidden'],
      title: 'Book 1',
    });
  });

  test('a deny whose when reads the patch and whose where holds hides the target of the item', async () => {
    const rule = locked({ where: () => ({ title: { ne: 'none' } }) });
    const patch = { patch: { title: 'Locked' } };
    expect(await singleAndSet(rule, 'update', patch)).toEqual({
      alone: 'core.not_found',
      batch: ['update core.not_found'],
      title: 'Book 1',
    });
  });

  test('a deny whose when reads the patch and whose check holds refuses the row the item writes', async () => {
    const rule = locked({ check: () => ({ title: 'Locked' }) });
    const patch = { patch: { title: 'Locked' } };
    expect(await singleAndSet(rule, 'update', patch)).toEqual({
      alone: 'core.forbidden',
      batch: 'core.forbidden',
      title: 'Book 1',
    });
  });

  test('a deny whose when reads the values refuses the new row of the create item', async () => {
    const rule = locked({
      actions: ['create'],
      when: (_context, input) => titleOf(input) === 'Locked',
      check: () => ({ title: 'Locked' }),
    });
    const values = { title: 'Locked', isbn: 'locked', addedBy: 'ada' };
    expect(await singleAndSet(rule, 'create', values)).toEqual({
      alone: 'core.forbidden',
      batch: ['create core.forbidden'],
      title: 'Book 1',
    });
  });

  test('a deny whose when reads the id refuses the archive item it names', async () => {
    const rule = locked({
      actions: ['archive'],
      when: (_context, input) => (input as { id?: unknown } | undefined)?.id !== undefined,
    });
    expect(await singleAndSet(rule, 'archive', {})).toEqual({
      alone: 'core.forbidden',
      batch: ['archive core.forbidden'],
      title: 'Book 1',
    });
  });
});

describe("a set's create item opens its gate under its own values, as the single create", () => {
  test('an allow over create whose when reads the values admits the create item that carries them', async () => {
    const open: RuleEntry = {
      ...writers,
      id: 'library.book.open',
      actions: ['create'],
      when: (_context, input) => titleOf(input) === 'Open',
    };
    const updaters: RuleEntry = {
      ...writers,
      id: 'library.book.updaters',
      actions: ['read', 'update'],
    };
    const { registry } = withCommand(
      'idle',
      function* () {
        yield* [];
        return [];
      } as never,
      'library.addBook',
      {},
      new Map([updaters, open].map((rule) => [rule.id, rule])),
    );
    const { adapter, invoker } = commandKit({ registry });
    await addBooks(adapter, 1);
    const answer = async (action: string, input: unknown) => {
      const out = await invoker.invoke(call(action, input, { carrier: ada }));
      return out.ok ? (((out.value ?? {}) as Partial<SetResult>).failed ?? 'ok') : out.error.code;
    };
    const alone = await answer('library.book.create', {
      title: 'Open',
      isbn: 'o-1',
      addedBy: 'ada',
    });
    const item = await answer('library.book.set', {
      create: [{ title: 'Open', isbn: 'o-2', addedBy: 'ada' }],
    });
    const { books } = await snapshot(adapter);
    expect({ alone, item, books: books.length }).toEqual({ alone: 'ok', item: [], books: 3 });
  });
});

/** Every input the `when` of the recording rule receives. */
const seen: unknown[] = [];
const owner = defineEntity({ prefix: 'own', fields: { name: field.string().index() } });
const note = defineEntity({
  prefix: 'note',
  fields: {
    title: field.string(),
    status: field.enum(['draft', 'done']).default('draft'),
    ownerId: field.string().index(),
  },
  relations: { owner: relation.one.own('owner', { by: 'id', to: 'ownerId' }) },
});
const deskBase = defineModuleBase({ id: 'desk', version: '0.1.0', entities: { owner, note } });
const desk = defineModule(deskBase, {
  policies: {
    owner: {
      all: defineRule(deskBase, owner, {
        effect: 'allow',
        actions: ['read', 'write'],
        principal: 'user',
      }),
    },
    note: {
      all: defineRule(deskBase, note, {
        effect: 'allow',
        actions: ['read', 'write'],
        principal: 'user',
      }),
    },
  },
});
const noteOf = { module: 'desk', entity: 'note' };
/** A deny whose `when` reads the values and whose `check` reaches the owner. */
const held: RuleEntry = {
  id: 'app.note.held',
  module: 'app',
  effect: 'deny',
  subject: noteOf,
  actions: ['create'],
  principal: ['user'],
  when: (_context, input) => titleOf(input) === 'Held',
  check: () => ({ owner: { is: { name: 'held' } } }),
  reason: 'Held.',
  disabled: false,
};
/** An allow whose `when` notes every input it receives. */
const recorded: RuleEntry = {
  id: 'app.note.recorded',
  module: 'app',
  effect: 'allow',
  subject: noteOf,
  actions: ['create'],
  principal: ['user'],
  when: (_context, input) => {
    seen.push(input);
    return true;
  },
  disabled: false,
};
const deskApp = defineApp({ id: 'desk-app', modules: [desk], policies: { add: [held, recorded] } });

/** The desk with one owner named held; `answer` gives a call's code, its failed items or `ok`. */
async function startDesk() {
  const runtime = await startTestRuntime(deskApp, { tenants: ['acme'] });
  const carrier = testCarrier(runtime.tenants.acme, testPrincipal('w'));
  const answer = async (action: string, input: unknown) => {
    const out = await runtime.invoker.invoke<unknown, Record<string, unknown>>({
      action,
      input,
      carrier,
      requestId: crypto.randomUUID(),
      signal: new AbortController().signal,
      commandId: crypto.randomUUID(),
    });
    if (!out.ok) return { code: out.error.code, value: undefined };
    const { failed } = (out.value ?? {}) as Partial<SetResult>;
    const code = failed === undefined ? 'ok' : failed.map((e) => `${e.operation} ${e.code}`);
    return { code, value: out.value };
  };
  const named = (await answer('desk.owner.create', { name: 'held' })).value as { id: string };
  return { answer, ownerId: named.id, stop: () => runtime.stop() };
}

/** The item inputs among the inputs a `when` saw (the batch at the gate of `set` left out). */
const itemsOf = (inputs: readonly unknown[]) => [
  ...new Set(
    inputs
      .filter((input) => typeof input === 'object' && input !== null && !('create' in input))
      .map((input) => JSON.stringify(input)),
  ),
];

describe("a set's create item is judged under its parsed values, as the single create", () => {
  test('a deny whose when reads the values and whose check reaches a relation refuses the create item after the write', async () => {
    const { answer, ownerId, stop } = await startDesk();
    const alone = await answer('desk.note.create', { title: 'Held', ownerId });
    const batch = await answer('desk.note.set', { create: [{ title: 'Held', ownerId }] });
    const free = await answer('desk.note.set', { create: [{ title: 'Free', ownerId }] });
    await stop();
    expect({ alone: alone.code, batch: batch.code, free: free.code }).toEqual({
      alone: 'core.forbidden',
      batch: 'core.forbidden',
      free: [],
    });
  });

  test('a when that reads a defaulted member sees the parsed, defaulted value at the create item', async () => {
    const { answer, ownerId, stop } = await startDesk();
    seen.length = 0;
    await answer('desk.note.create', { title: 'Due', ownerId });
    const alone = itemsOf(seen);
    seen.length = 0;
    await answer('desk.note.set', { create: [{ title: 'Due', ownerId }] });
    const items = itemsOf(seen);
    await stop();
    expect(alone).toEqual([JSON.stringify({ title: 'Due', status: 'draft', ownerId })]);
    expect(items).toEqual(alone);
  });
});
