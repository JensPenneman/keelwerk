import {
  defineApp,
  defineCommand,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineRule,
  field,
  type PrincipalContext,
  pageOf,
  type RuleEntry,
  rowOf,
  shape,
} from '@keelwerk/core';
import { onTestFinished } from 'vitest';
import { startTestRuntime } from '../../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../../src/harness/test-principal.ts';
import type { TestRuntimeOptions } from '../../../src/harness/test-runtime-options.ts';
import { call } from './core-actions-kit.ts';

const note = defineEntity({
  prefix: 'note',
  fields: { label: field.string().index(), hint: field.string().optional().maskable() },
});
const base = defineModuleBase({ id: 'desk', version: '0.1.0', entities: { note } });

const peek = defineQuery(base, note, {
  input: shape({ limit: field.integer().optional() }),
  output: pageOf(note),
  read: (_input, ctx) => ctx.target.query({ sort: [{ field: 'label', direction: 'asc' }] }),
});
const stamp = defineCommand(base, note, {
  input: shape({ limit: field.integer().optional() }),
  output: rowOf(note),
  *decide(_input, row, ctx) {
    const event = ctx.write.desk.note.update(row, { label: row.label });
    yield* [];
    return { events: [event], result: row };
  },
});

/** Whether a call asks for what the rules of this app read: the limit 7, or archived notes too. */
const asks = (_ctx: unknown, input: unknown): boolean => {
  const { limit, maxChanges, includeArchived } = (input ?? {}) as Record<string, unknown>;
  return limit === 7 || maxChanges === 7 || includeArchived === true;
};

const desk = defineModule(base, {
  entityActions: { note: { peek, stamp } },
  policies: {
    note: {
      staff: defineRule(base, note, {
        effect: 'allow',
        actions: ['*'],
        principal: 'user',
        where: (ctx) => ctx.principal.subject !== 'asking',
      }),
    },
  },
});

/** A rule of the app over the reads of the note b for one caller, in a call that `asks`. */
const asked = (
  subject: string,
  rule: Pick<RuleEntry, 'effect' | 'fields' | 'reason'>,
): RuleEntry => ({
  id: `app.${subject}`,
  module: 'desk',
  subject: { module: 'desk', entity: 'note' },
  actions: ['read'],
  principal: 'user',
  when: asks,
  where: (ctx) => (ctx as PrincipalContext<'user'>).principal.subject === subject && { label: 'b' },
  disabled: false,
  ...rule,
});
const app = defineApp({
  id: 'desk-app',
  modules: [desk],
  policies: {
    add: [
      asked('asking', { effect: 'allow' }),
      asked('denied', { effect: 'deny', reason: 'The note is closed.' }),
      asked('masked', { effect: 'deny', fields: ['hint'], reason: 'The hint is not shown.' }),
    ],
  },
});

type Row = { readonly label: string; readonly hint?: string };
type Page = { readonly items: readonly Row[]; readonly total?: number };

/** The rows a caller is shown, by label, with `-` where the hint is masked. */
const shown = (rows: readonly Row[]) =>
  rows.map(({ label, hint }) => (hint === undefined ? `${label}-` : label)).join(' ');

const every = { query: 'a b c of 3', peek: 'a b c', changes: 'a b c' };
const refused = 'core.forbidden';

/** The callers of this app, by the rule each one meets. */
const callers = ['owner', 'asking', 'denied', 'masked'] as const;

/**
 * Stores the notes a, b and c and gives, for each caller, what its reads and a command show without
 * the limit the rules read and with it, or the code of the refusal. The store selects the rows, the
 * process shapes and masks them.
 */
export async function readAnswers(options: Pick<TestRuntimeOptions, 'adapter' | 'external'>) {
  const runtime = await startTestRuntime(app, { tenants: ['acme'], ...options });
  onTestFinished(() => runtime.stop());
  const ask = async <T>(
    subject: string,
    action: string,
    input: unknown,
    show: (value: T) => string,
  ): Promise<string> => {
    const carrier = testCarrier(runtime.tenants.acme, testPrincipal(subject));
    const outcome = await call(runtime.invoker, carrier, `desk.note.${action}`, input);
    return outcome.ok ? show(outcome.value as T) : outcome.error.code;
  };
  const since = new Map<string, string>();
  for (const subject of callers) {
    const start = { ids: [], includeArchived: true };
    since.set(subject, await ask<{ state: string }>(subject, 'get', start, ({ state }) => state));
  }
  const ids: string[] = [];
  for (const label of ['a', 'b', 'c']) {
    ids.push(await ask<{ id: string }>('owner', 'create', { label, hint: 'h' }, ({ id }) => id));
  }
  const sort = [{ field: 'label', direction: 'asc' }];
  const answers: Record<string, Record<string, string>> = {};
  for (const subject of callers) {
    for (const limit of [undefined, 7]) {
      const given = limit === undefined ? {} : { limit };
      const changesInput = { since: since.get(subject), ...(limit && { maxChanges: limit }) };
      answers[`${subject}${limit === undefined ? '' : ', limit 7'}`] = {
        query: await ask<Page>(
          subject,
          'query',
          { sort, total: true, ...given },
          (page) => `${shown(page.items)} of ${page.total}`,
        ),
        peek: await ask<Page>(subject, 'peek', given, ({ items }) => shown(items)),
        changes: await ask<{ created: readonly string[] }>(
          subject,
          'changes',
          changesInput,
          ({ created }) => created.map((id) => 'abc'[ids.indexOf(id)]).join(' '),
        ),
        stamp: await ask<Row>(subject, 'stamp', { id: ids[1], ...given }, (row) => shown([row])),
      };
    }
  }
  return answers;
}

/**
 * What `readAnswers` gives: a rule that reads the limit selects and masks the rows of a call that
 * names it. The answer of a command is planned as the read, which has no call of its own.
 */
export const readInputAnswers = {
  owner: { ...every, stamp: 'b' },
  'owner, limit 7': { ...every, stamp: 'b' },
  asking: { query: refused, peek: refused, changes: refused, stamp: refused },
  'asking, limit 7': { query: 'b of 1', peek: 'b', changes: 'b', stamp: refused },
  denied: { ...every, stamp: 'b' },
  'denied, limit 7': { query: 'a c of 2', peek: 'a c', changes: 'a c', stamp: 'b' },
  masked: { ...every, stamp: 'b' },
  'masked, limit 7': { query: 'a b- c of 3', peek: 'a b- c', changes: 'a b c', stamp: 'b' },
};
