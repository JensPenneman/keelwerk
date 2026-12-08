import {
  defineApp,
  defineCommand,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  invoke,
  shape,
} from '@keelwerk/core';

const line = defineEntity({ prefix: 'lin', fields: { text: field.string({ maxLength: 80 }) } });
const ledgerBase = defineModuleBase({
  id: 'ledger',
  version: '0.1.0',
  entities: { line },
});

/** Declares serializable: it guards a rule that two units at read committed could both pass. */
const guarded = defineCommand(ledgerBase, {
  input: shape({}),
  output: shape({ done: field.boolean() }),
  principal: 'user',
  execution: 'sync',
  isolation: 'serializable',
  *decide(_input, ctx) {
    const id = yield* ctx.newId(line);
    return {
      events: [ctx.write.ledger.line.create({ id, text: 'guarded' })],
      result: { done: true },
    };
  },
});
/** Declares nothing, so its unit opens at the default level, and invokes the guarded command. */
const plainCaller = defineCommand(ledgerBase, {
  input: shape({}),
  output: shape({ done: field.boolean() }),
  principal: 'user',
  execution: 'sync',
  decide: () => ({ events: [], effects: [invoke(guarded, {})], result: { done: true } }),
});
/** Declares serializable and invokes the guarded command, which then runs at the level it declares. */
const strictCaller = defineCommand(ledgerBase, {
  input: shape({}),
  output: shape({ done: field.boolean() }),
  principal: 'user',
  execution: 'sync',
  isolation: 'serializable',
  decide: () => ({ events: [], effects: [invoke(guarded, {})], result: { done: true } }),
});

/** Declares nothing and invokes the guarded command: it sits between a strict caller and the guarded one. */
const relay = defineCommand(ledgerBase, {
  input: shape({}),
  output: shape({ done: field.boolean() }),
  principal: 'user',
  execution: 'sync',
  decide: () => ({ events: [], effects: [invoke(guarded, {})], result: { done: true } }),
});
/** Declares serializable and invokes the relay, so the guarded command runs at depth 2. */
const deepCaller = defineCommand(ledgerBase, {
  input: shape({}),
  output: shape({ done: field.boolean() }),
  principal: 'user',
  execution: 'sync',
  isolation: 'serializable',
  decide: () => ({ events: [], effects: [invoke(relay, {})], result: { done: true } }),
});

const ledger = defineModule(ledgerBase, {
  actions: { guarded, plainCaller, strictCaller, relay, deepCaller },
  policies: {
    guarded: { open: defineRule(ledgerBase, guarded, { effect: 'allow', principal: 'user' }) },
    plainCaller: {
      open: defineRule(ledgerBase, plainCaller, { effect: 'allow', principal: 'user' }),
    },
    strictCaller: {
      open: defineRule(ledgerBase, strictCaller, { effect: 'allow', principal: 'user' }),
    },
    relay: { open: defineRule(ledgerBase, relay, { effect: 'allow', principal: 'user' }) },
    deepCaller: {
      open: defineRule(ledgerBase, deepCaller, { effect: 'allow', principal: 'user' }),
    },
  },
});

const app = defineApp({ id: 'serializable-invoke-app', modules: [ledger] as const });

export const serializableInvokeApp: typeof app = app;
