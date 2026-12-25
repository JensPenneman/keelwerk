import {
  core,
  defineApp,
  defineCommand,
  defineContribution,
  defineEntity,
  defineFill,
  defineModule,
  defineModuleBase,
  defineReaction,
  defineRule,
  field,
  type Id,
  type PrincipalResolver,
  shape,
  within,
} from '@keelwerk/core';
import { describe, expect, onTestFinished, test } from 'vitest';
import { createLocalClient } from '../../src/harness/create-local-client.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';

const entities = {
  /** A row whose id is a principal's. */
  pass: defineEntity({ prefix: 'dpa', principal: 'desk.pass', fields: { label: field.string() } }),
  /** A row that asks an inline reaction for a pass: a minted one, or one under the id it names. */
  order: defineEntity({ prefix: 'dor', fields: { names: field.string().optional() } }),
};
const toCore = defineContribution(core, {});
const base = defineModuleBase({
  id: 'desk',
  version: '0.1.0',
  entities,
  contributions: { toCore },
});
const user = { principal: 'user' } as const;

const prepared = defineCommand(base, {
  ...user,
  input: shape({}),
  *prepare(_input, ctx) {
    return { id: yield* ctx.newId(entities.pass) };
  },
  decide: (_input, ctx) => [ctx.write.desk.pass.create({ id: ctx.prepared.id, label: 'prepared' })],
});
const unnamed = defineCommand(base, {
  ...user,
  input: shape({}),
  decide: (_input, ctx) => [ctx.write.desk.pass.create({ label: 'unnamed' })],
});
const place = defineCommand(base, {
  ...user,
  input: shape({ names: field.string().optional() }),
  decide: (input, ctx) => [ctx.write.desk.order.create(input)],
});
const onOrder = defineReaction(base, {
  on: 'desk.order.created',
  timing: 'inline',
  *react(event, ctx) {
    const named = (event.state as { names?: string }).names as Id<'desk.pass'> | undefined;
    const id = named ?? (yield* ctx.newId(entities.pass));
    return [ctx.write.desk.pass.create({ id, label: 'ordered' })];
  },
});

/** The app with a resolver, `over` applied to it: built with its module's context, or a plain value. */
function appWith(over: Partial<PrincipalResolver>, form: 'built' | 'value' = 'built') {
  const resolver: PrincipalResolver = {
    id: 'desk.pass',
    describe: () => ({ scheme: 'bearer' }),
    // biome-ignore lint/correctness/useYield: a resolver is a generator by contract; this one asks for nothing
    *resolve() {
      return null;
    },
    ...over,
  };
  const built = defineFill(within(base, toCore), 'principalResolvers', () => [resolver]);
  const allow = { effect: 'allow', principal: 'user' } as const;
  const desk = defineModule(base, {
    actions: { prepared, unnamed, place },
    reactions: { onOrder },
    policies: {
      prepared: { user: defineRule(base, prepared, allow) },
      unnamed: { user: defineRule(base, unnamed, allow) },
      place: { user: defineRule(base, place, allow) },
    },
    contributes: {
      toCore: { extensionPoints: { principalResolvers: form === 'built' ? built : [resolver] } },
    },
  });
  return defineApp({ id: 'principal-rows', modules: [desk] as const });
}

async function boot(over: Partial<PrincipalResolver> = {}) {
  const runtime = await startTestRuntime(appWith(over), { tenants: ['acme'] });
  onTestFinished(() => runtime.stop());
  return createLocalClient(runtime, { principal: testPrincipal('ada'), tenant: 'acme' });
}

describe('the rows of an entity that names a principal resolver (8.5)', () => {
  test('a pass takes an id minted in the command, in its prepare or by the kernel', async () => {
    const client = await boot();
    expect(await client.attempt('desk.prepared', {})).toMatchObject({ ok: true });
    expect(await client.attempt('desk.unnamed', {})).toMatchObject({ ok: true });
  });

  test('an inline reaction mints the id of a pass; an id it was told ends the call', async () => {
    const client = await boot();
    expect(await client.attempt('desk.place', {})).toMatchObject({ ok: true });
    expect(await client.attempt('desk.place', { names: crypto.randomUUID() })).toMatchObject({
      ok: false,
      error: { kind: 'internal', code: 'core.request_not_allowed' },
    });
  });

  test('a resolver that is a value is held to the same rule when the app is defined', () => {
    expect(() => appWith({}, 'value')).not.toThrow();
    expect(() => appWith({ id: 'desk.guest', rows: null }, 'value')).not.toThrow();
    expect(() => appWith({ id: 'desk.guest' }, 'value')).toThrow('principalEntityMissing');
  });

  test.each([
    ['an entity names it', {}, true],
    ['it says rows: null', { id: 'desk.guest', rows: null }, true],
    ['neither', { id: 'desk.guest' }, false],
  ] as const)(
    'a resolver built with its module context runs when %s: %o -> %s',
    async (_name, over, ok) => {
      const client = await boot(over);
      const outcome = await client.attempt('desk.unnamed', {});
      expect(outcome).toMatchObject(ok ? { ok } : { ok, error: { kind: 'internal' } });
    },
  );
});
