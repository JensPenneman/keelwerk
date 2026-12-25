import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post } from '../../test/authorization/post-fixture.ts';
import type { FieldKind } from '../storage/field-kind.ts';
import type { CaslRule } from './casl-rule.ts';
import { compilePlan } from './compile-plan.ts';
import { evaluateGate } from './evaluate-gate.ts';
import { exportCaslRules } from './export-casl-rules.ts';
import { isAlways } from './is-always.ts';
import type { NormalizedRule } from './normalized-rule.ts';
import { plainRowMatcher } from './plain-row-matcher.ts';

const user = context();
const matches = plainRowMatcher();
const exported = (...rules: NormalizedRule[]) =>
  exportCaslRules({ rules, principal: user.principal, scope: user.scope });
const base = { id: 'doc.post.one', principal: 'user', reason: 'Locked.' } as const;
const everyone = rule({ ...base, id: 'doc.post.all', effect: 'allow', actions: ['*'] });
const locked = () => ({ status: 'locked' });
const always = () => true;
const never = () => false;

const actions = {
  get: entityAction('get', { generated: 'get' }),
  create: entityAction('create', { generated: 'create' }),
  update: entityAction('update', { generated: 'update' }),
  archive: entityAction('archive', { generated: 'archive' }),
  stamp: entityAction('stamp'),
  open: entityAction('open', { instance: false }),
  search: entityAction('search', { kind: 'query' }),
};
type ActionName = keyof typeof actions;
type Row = { readonly id: string; readonly status: string };

/** What a client reads from the export for a row: the last entry that names the action and matches decides. */
function clientAnswer(rules: readonly CaslRule[], name: ActionName, row: Row) {
  const naming = rules.filter(
    ({ action }) =>
      action.includes(name) ||
      action.includes('manage') ||
      (action.includes('read') && actions[name].kind === 'query'),
  );
  if (naming.some((one) => one.serverOnly === true)) return 'asks the server';
  const last = naming.findLast(
    ({ conditions }) => conditions === undefined || conditions.status === row.status,
  );
  return last !== undefined && last.inverted !== true ? 'allowed' : 'refused';
}

/** Whether the gate opens and the plan admits the row; a deny whose check is every row meets a change by its where. */
function serverAdmits(rules: readonly NormalizedRule[], name: ActionName, row: Row): boolean {
  const action = actions[name];
  if (!evaluateGate({ rules, action, context: user }).allowed) return false;
  const plan = compilePlan({ rules, action, entity: post, context: user });
  const denied = plan.denies.some(
    ({ where, check }) => check !== null && isAlways(check) && matches(where, row),
  );
  return plan.kind !== 'never' && matches(plan.where, row) && !denied;
}

/** Each read of the export for these rules that the gate or the plan refuses, and how many reads it allows. */
function compared(rules: readonly NormalizedRule[]) {
  const entries = exported(...rules);
  const allowed = (Object.keys(actions) as ActionName[])
    .flatMap((name) => ['open', 'locked'].map((status) => ({ name, row: { id: '1', status } })))
    .filter(({ name, row }) => clientAnswer(entries, name, row) === 'allowed');
  const more = allowed.filter(({ name, row }) => !serverAdmits(rules, name, row));
  return { allowed: allowed.length, more };
}

const conditions = [undefined, always, never, locked];
const lists = [
  ['read'],
  ['create'],
  ['update'],
  ['write'],
  ['read', 'write'],
  ['stamp'],
  ['open'],
  ['search'],
  ['*'],
];
const shapes = lists.flatMap((list) =>
  conditions.flatMap((where) =>
    conditions.map((check) => ({
      actions: list,
      ...(where === undefined ? {} : { where }),
      ...(check === undefined ? {} : { check }),
    })),
  ),
);

describe('the client export stays within the gate and the plans (section 8.7)', () => {
  test.each(['allow', 'deny'] as const)(
    'for %s rules of every shape, the gate and the plan admit what a client reads as allowed',
    (effect) => {
      const results = shapes.map((shape) => {
        const one = rule({ ...base, effect, ...shape });
        return compared(effect === 'allow' ? [one] : [everyone, one]);
      });
      expect(results.flatMap(({ more }) => more)).toEqual([]);
      expect(results.filter(({ allowed }) => allowed > 0).length).toBeGreaterThan(20);
    },
  );

  test("a deny whose check is every row is the server's where it covers a create", () => {
    for (const list of [['create', 'update'], ['create'], ['set'], ['stamp'], ['*']]) {
      const one = rule({ ...base, effect: 'deny', actions: list, where: locked, check: always });
      expect(exported(one)).toEqual([
        expect.objectContaining({ inverted: true, serverOnly: true, reason: 'Locked.' }),
      ]);
      expect(exported(one)[0]).not.toHaveProperty('conditions');
    }
    const one = rule({
      ...base,
      effect: 'deny',
      actions: ['create', 'update'],
      where: locked,
      check: always,
    });
    const given = { rules: [everyone, one], action: actions.create, context: user };
    expect(evaluateGate(given).allowed).toBe(false);
    expect(compilePlan({ ...given, entity: post }).kind).toBe('never');
  });

  test('a deny whose check is every row carries its where over reads and changes, and none when that is every row', () => {
    for (const list of [['read'], ['update', 'archive', 'restore']]) {
      const [one] = exported(
        rule({ ...base, effect: 'deny', actions: list, where: locked, check: always }),
      );
      expect(one).toMatchObject({ inverted: true, conditions: { status: 'locked' } });
      expect(one).not.toHaveProperty('serverOnly');
    }
    const [whole] = exported(rule({ ...base, effect: 'deny', actions: ['*'], check: always }));
    expect(whole).toEqual({
      action: ['manage'],
      subject: 'doc.post',
      inverted: true,
      reason: 'Locked.',
    });
  });

  test("an allow whose check is no row is the server's over a write and carries its where over reads", () => {
    const allow = (list: string[]) =>
      exported(rule({ ...base, effect: 'allow', actions: list, where: locked, check: never }))[0];
    expect(allow(['update'])).toMatchObject({ serverOnly: true });
    expect(allow(['read', 'archive'])).toMatchObject({ serverOnly: true });
    expect(allow(['read'])).toMatchObject({ conditions: { status: 'locked' } });
    expect(allow(['read'])).not.toHaveProperty('serverOnly');
  });

  test('an allow whose check is every row carries its where, over a create too', () => {
    const [one] = exported(
      rule({ ...base, effect: 'allow', actions: ['*'], where: locked, check: always }),
    );
    expect(one).toMatchObject({ action: ['manage'], conditions: { status: 'locked' } });
    expect(one).not.toHaveProperty('serverOnly');
  });

  test('a rule whose where is no row is left out, whatever its check', () => {
    for (const effect of ['allow', 'deny'] as const)
      for (const check of [always, never, locked])
        expect(exported(rule({ ...base, effect, where: never, check }))).toEqual([]);
  });

  test("a rule whose when takes the input is the server's; a when over the caller is answered", () => {
    for (const effect of ['allow', 'deny'] as const) {
      const byInput = (_ctx: unknown, input: unknown) => input !== undefined;
      const declared = (_ctx: unknown, _input: unknown) => true;
      for (const when of [byInput, declared])
        expect(exported(rule({ ...base, effect, when }))).toEqual([
          expect.objectContaining({ serverOnly: true }),
        ]);
      const reads: ((ctx: unknown, input: unknown) => boolean)[] = [
        (_ctx, input = undefined) => input !== undefined,
        (_ctx, input = {}) => (input as { limit?: unknown }).limit === 7,
        (_ctx, input = {}) => 'limit' in (input as object),
        (...given) => (given[1] as { limit?: unknown }).limit === 7,
        (...given) => Object.keys(given[1] ?? {}).length > 0,
        (...given) => (given[1] as { range: { from: number } }).range.from === 7,
      ];
      for (const when of reads) {
        expect(when.length).toBeLessThan(2);
        expect(exported(rule({ ...base, effect, when }))).toEqual([
          expect.objectContaining({ serverOnly: true }),
        ]);
      }
      expect(exported(rule({ ...base, effect, when: () => false }))).toEqual([]);
      const [one] = exported(
        rule({ ...base, effect, when: (ctx) => ctx.principal.kind === 'user' }),
      );
      expect(one).toMatchObject({ action: ['manage'] });
      expect(one).not.toHaveProperty('serverOnly');
    }
  });

  test("a rule that reads a flag is the server's", () => {
    const frozen = (ctx: typeof user) => ctx.flags.library?.frozen === true;
    for (const effect of ['allow', 'deny'] as const)
      for (const part of [{ when: frozen }, { where: frozen }, { check: frozen }])
        expect(exported(rule({ ...base, effect, ...part }))).toEqual([
          expect.objectContaining({ serverOnly: true }),
        ]);
  });

  test('an action named by its reference is exported by its name', () => {
    const [one] = exported(
      rule({ ...base, effect: 'deny', actions: ['doc.post.update', 'stamp'] }),
    );
    expect(one?.action).toEqual(['stamp', 'update']);
  });

  test('a rule over a module-level action is decided by its when alone', () => {
    const subject = { module: 'doc' };
    for (const part of [{ where: never }, { where: locked }, { check: locked }])
      expect(
        exported(rule({ ...base, effect: 'deny', subject, actions: ['publish'], ...part })),
      ).toEqual([{ action: ['publish'], subject: 'doc', inverted: true, reason: 'Locked.' }]);
  });

  test('a deny with an empty field list denies the row', () => {
    const [one] = exported(rule({ ...base, effect: 'deny', actions: ['update'], fields: [] }));
    expect(one).not.toHaveProperty('fields');
  });

  test("an order is written for a number on a field that has a value, else it is the server's", () => {
    for (const op of ['lt', 'lte', 'gt', 'gte']) {
      const order = (value: unknown) =>
        exported(rule({ ...base, effect: 'allow', where: () => ({ score: { [op]: value } }) }))[0];
      expect(order(5)?.conditions).toEqual({ score: { [`$${op}`]: 5, $ne: null } });
      expect(order('9.50')).toMatchObject({ serverOnly: true });
    }
  });

  test("a comparison with a number that is NaN or infinite is the server's", () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY])
      for (const where of [{ eq: value }, { in: [value] }, { lt: value }]) {
        const [one] = exported(rule({ ...base, effect: 'deny', where: () => ({ score: where }) }));
        expect(one).toMatchObject({ serverOnly: true });
        expect(one).not.toHaveProperty('conditions');
      }
  });

  test("a comparison with a field whose wire text is another is the server's", () => {
    const id = '0193e4a0-0000-7000-8000-000000000001';
    const day = Temporal.PlainDate.from('2026-12-24');
    const at = Temporal.Instant.from('2026-12-24T10:00:00Z');
    const cases: readonly (readonly [string, FieldKind | undefined, unknown, unknown])[] = [
      ['id', undefined, id, undefined],
      ['ownerId', 'ref', id, undefined],
      ['price', 'decimal', '9.5', undefined],
      ['bytes', 'binary', new Uint8Array([1, 2]), undefined],
      ['at', 'instant', at, undefined],
      ['at', undefined, at, undefined],
      ['day', 'date', day, undefined],
      ['wide', 'integer', 5n, undefined],
      ['count', 'integer', 5, 5],
      ['no', 'serial', 5, 5],
      ['status', 'enum', 'open', 'open'],
      ['owner', 'subject', 'u1', 'u1'],
      ['done', 'boolean', false, false],
    ];
    const written = (field: string, kind: FieldKind | undefined, where: unknown) =>
      exportCaslRules({
        rules: [rule({ ...base, effect: 'deny', where: () => ({ [field]: where }) })],
        principal: user.principal,
        scope: user.scope,
        fieldKind: () => kind,
      })[0];
    const server = expect.objectContaining({ serverOnly: true });
    for (const [field, kind, value, plain] of cases) {
      const forms = [
        [{ eq: value }, plain],
        [{ ne: value }, { $ne: plain }],
        [{ in: [value] }, { $in: [plain] }],
        [{ nin: [value] }, { $nin: [plain] }],
      ];
      for (const [where, form] of forms)
        expect(written(field, kind, where)).toEqual(
          plain === undefined ? server : expect.objectContaining({ conditions: { [field]: form } }),
        );
    }
    expect(written('days', 'set', { contains: day })).toEqual(server);
    expect(written('tags', 'set', { contains: 'a' })?.conditions).toEqual({ tags: 'a' });
  });

  test("a comparison on a personal field is the server's, a test for a value is written", () => {
    const written = (where: unknown) =>
      exportCaslRules({
        rules: [rule({ ...base, effect: 'deny', where: () => ({ mail: where }) })],
        principal: user.principal,
        scope: user.scope,
        fieldKind: () => 'personal',
      })[0];
    for (const where of [
      { eq: 'a' },
      { ne: 'a' },
      { in: ['a'] },
      { nin: ['a'] },
      { contains: 'a' },
      { startsWith: 'a' },
      { lt: 5 },
      { gte: 5 },
    ]) {
      expect(written(where)).toMatchObject({ serverOnly: true });
      expect(written(where)).not.toHaveProperty('conditions');
    }
    expect(written({ isNull: true })?.conditions).toEqual({ mail: null });
  });
});
