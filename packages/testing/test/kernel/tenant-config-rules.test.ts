import { describe, expect, test } from 'vitest';
import { type TestPrincipal, testPrincipal } from '../../src/harness/test-principal.ts';
import {
  bootRules,
  getAroundSet,
  getCases,
  open,
  setCases,
  setsBy,
  threeSets,
} from './support/tenant-config-rules-kit.ts';

type Ctx = {
  readonly principal: { readonly kind: string; readonly claims: Readonly<Record<string, unknown>> };
};
const isAdmin = (ctx: Ctx) => ctx.principal.claims.admin === true;
const admin = testPrincipal('ada', { claims: { admin: true } });
const bob = testPrincipal('bob');
const nobody = testPrincipal(null);
const forbidden = 'core.forbidden';
const adminsOnly = { effect: 'deny', actions: ['set'], reason: 'Admins only.' };

/**
 * Rules whose `where` tests the principal, each with who makes the sets, their answers and the
 * setting after them: the first set is judged as every later one.
 */
const principalCases: readonly (readonly [
  string,
  Readonly<Record<string, object>>,
  readonly TestPrincipal[],
  readonly string[],
  string,
])[] = [
  [
    'an allow whose where tests the principal and whose check tests the row',
    {
      open: { ...open, actions: ['set'], where: isAdmin, check: () => ({ revision: { lt: 100 } }) },
    },
    [bob, admin, bob],
    [forbidden, 'ok', forbidden],
    'twice',
  ],
  [
    'an allow whose where tests the principal and whose check holds always',
    { open: { ...open, actions: ['set'], where: isAdmin, check: () => true } },
    [bob, admin, bob],
    [forbidden, 'ok', forbidden],
    'twice',
  ],
  [
    'a deny whose where tests the principal and whose check holds always',
    {
      open: { ...open, actions: ['set'] },
      shut: { ...adminsOnly, where: (ctx: Ctx) => !isAdmin(ctx), check: () => true },
    },
    [admin, bob, admin],
    ['ok', forbidden, 'ok'],
    'thrice',
  ],
  [
    'a deny whose where tests the principal and whose check tests the row',
    {
      open: { ...open, actions: ['set'] },
      shut: {
        ...adminsOnly,
        where: (ctx: Ctx) => !isAdmin(ctx),
        check: () => ({ revision: { gte: 0 } }),
      },
    },
    [admin, bob, admin],
    ['ok', forbidden, 'ok'],
    'thrice',
  ],
  [
    'an allow without a principal list whose where admits users only',
    {
      users: {
        effect: 'allow',
        public: true,
        actions: ['set'],
        where: (ctx: Ctx) => ctx.principal.kind === 'user',
        check: () => ({ revision: { lt: 100 } }),
      },
    },
    [nobody, nobody, bob],
    ['core.unauthenticated', 'core.unauthenticated', 'ok'],
    'thrice',
  ],
];

describe('config.set changes the notice row: the start row, then the stored one (G10)', () => {
  test.each(setCases)(
    '%s: a set refused before the store stores nothing',
    async (_name, specs, answers, greeting) => {
      expect(await threeSets(await bootRules(specs))).toEqual({ answers, greeting });
    },
  );

  test.each(principalCases)(
    '%s: the first set is judged as every later one',
    async (_name, specs, principals, answers, greeting) => {
      expect(await setsBy(await bootRules(specs), principals)).toEqual({ answers, greeting });
    },
  );

  test('a where that decides on the principal alone allows the one it holds for', async () => {
    const runtime = await bootRules({ open: { ...open, where: isAdmin } });
    const refused = await runtime.call('knobs.config.set', { values: { greeting: 'no' } });
    expect(refused.ok ? 'ok' : refused.error.code).toBe(forbidden);
    const allowed = await runtime.call('knobs.config.set', { values: { greeting: 'yes' } }, admin);
    expect(allowed).toMatchObject({ ok: true, value: { fields: ['greeting'] } });
    const second = await runtime.call('knobs.config.set', { values: { greeting: 'again' } }, admin);
    expect(second.ok).toBe(true);
    expect(await runtime.greeting()).toBe('again');
  });

  test('a set refused at the notice step keeps its values, adds no notice and stays refused for its command id', async () => {
    // Once armed, the check fails only the third time it is judged: at the gate, before the
    // store, then in the notice step of the next set.
    const judged = { armed: false, count: 0 };
    const runtime = await bootRules({
      open: {
        ...open,
        actions: ['set'],
        check: () => {
          if (judged.armed) judged.count += 1;
          return judged.count !== 3;
        },
      },
    });
    const ada = testPrincipal('ada');
    const id = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
    const set = async (greeting: string, n: number) => {
      const outcome = await runtime.call('knobs.config.set', { values: { greeting } }, ada, id(n));
      return outcome.ok ? 'ok' : outcome.error.code;
    };
    const first = { revision: 1, events: ['knobs.config.created', 'knobs.config.changed'] };
    expect(await set('once', 1)).toBe('ok');
    expect(await runtime.notice()).toEqual(first);
    judged.armed = true;
    expect(await set('twice', 2)).toBe(forbidden);
    expect([await runtime.greeting(), await runtime.notice()]).toEqual(['twice', first]);
    expect(await set('twice', 2)).toBe(forbidden);
    expect([await runtime.greeting(), await runtime.notice()]).toEqual(['twice', first]);
    expect(await set('twice', 3)).toBe('ok');
    expect(await runtime.notice()).toEqual({
      revision: 2,
      events: [...first.events, 'knobs.config.changed'],
    });
  });

  test('an anonymous caller whose set a deny refuses by its check is forbidden, not asked to sign in', async () => {
    const runtime = await bootRules({
      open: { ...open, actions: ['set'], principal: 'anonymous' },
      shut: { effect: 'deny', actions: ['set'], check: () => true, reason: 'Not now.' },
    });
    const outcome = await runtime.call('knobs.config.set', { values: { greeting: 'no' } }, nobody);
    expect(outcome.ok ? 'ok' : outcome.error.code).toBe(forbidden);
    expect(await runtime.greeting()).toBe('hello');
  });
});

describe('config.get reads the stored notice row, or the start row before any set (G10)', () => {
  test.each(getCases)('%s: before a set, then after one', async (_name, specs, answers) => {
    expect(await getAroundSet(await bootRules(specs))).toEqual(answers);
  });
});

describe('an anonymous caller refused at the gate is asked to sign in (G10)', () => {
  test('a get and a set under an allow for users are unauthenticated and store nothing', async () => {
    const runtime = await bootRules({ open });
    const get = await runtime.call('knobs.config.get', {}, nobody);
    const set = await runtime.call('knobs.config.set', { values: { greeting: 'no' } }, nobody);
    expect([get, set].map((outcome) => (outcome.ok ? 'ok' : outcome.error.code))).toEqual([
      'core.unauthenticated',
      'core.unauthenticated',
    ]);
    expect(await runtime.notice()).toEqual({ revision: undefined, events: [] });
    expect(await runtime.greeting()).toBe('hello');
  });
});

describe("a set's notice row is judged under the call's input, before the store and after it", () => {
  const greetingOf = (input: unknown) =>
    (input as { values?: { greeting?: unknown } } | undefined)?.values?.greeting;

  test('an allow whose when reads the values admits the set they name', async () => {
    const runtime = await bootRules({
      open: {
        ...open,
        actions: ['set'],
        when: (_ctx: Ctx, input: unknown) => greetingOf(input) === 'yes',
      },
    });
    const outcome = await runtime.call('knobs.config.set', { values: { greeting: 'yes' } });
    expect(outcome.ok ? 'ok' : outcome.error.code).toBe('ok');
  });

  test('a deny whose when reads the values refuses their set before they are stored', async () => {
    const runtime = await bootRules({
      open: { ...open, actions: ['set'] },
      shut: {
        effect: 'deny',
        actions: ['set'],
        when: (_ctx: Ctx, input: unknown) => greetingOf(input) === 'bad',
        check: () => ({ revision: { gte: 0 } }),
        reason: 'Not that one.',
      },
    });
    const set = async (greeting: string) => {
      const outcome = await runtime.call('knobs.config.set', { values: { greeting } });
      return outcome.ok ? 'ok' : outcome.error.code;
    };
    expect([await set('fine'), await set('bad'), await runtime.greeting()]).toEqual([
      'ok',
      forbidden,
      'fine',
    ]);
  });
});
