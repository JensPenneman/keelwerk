import {
  defineApp,
  defineCommand,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  type Id,
  shape,
} from '@keelwerk/core';

const entities = {
  person: defineEntity({
    prefix: 'bkp',
    dataSubject: 'id',
    fields: { email: field.string().personal() },
  }),
  /** A row the subject owns, whose id is the principal id of a session. */
  session: defineEntity({
    prefix: 'bks',
    dataSubject: 'ownerId',
    principal: 'test.principal',
    fields: { ownerId: field.subject(), label: field.string() },
  }),
  /** A row the subject owns that is no principal: its creator may name its id. */
  card: defineEntity({
    prefix: 'bkc',
    dataSubject: 'ownerId',
    fields: { ownerId: field.subject() },
  }),
  /** What a backend command writes. */
  note: defineEntity({ prefix: 'bkn', tenancy: 'backend', fields: { text: field.string() } }),
};
const base = defineModuleBase({ id: 'bk', version: '0.1.0', entities });

const enrol = defineCommand(base, {
  input: shape({ email: field.string() }),
  output: shape({ id: field.string() }),
  principal: 'operator',
  *decide(input, ctx) {
    const id = yield* ctx.newId(entities.person);
    return { events: [ctx.write.bk.person.create({ id, email: input.email })], result: { id } };
  },
});

const open = defineCommand(base, {
  input: shape({ ownerId: field.subject() }),
  output: shape({ id: field.string() }),
  principal: 'operator',
  *decide(input, ctx) {
    const id = yield* ctx.newId(entities.session);
    return {
      events: [ctx.write.bk.session.create({ id, ownerId: input.ownerId, label: 'session' })],
      result: { id },
    };
  },
});

const named = {
  input: shape({ id: field.string(), ownerId: field.subject() }),
  output: shape({ id: field.string() }),
  principal: ['user', 'operator'],
} as const;

/** Keeps a card under the id its caller names. */
const keep = defineCommand(base, {
  ...named,
  principal: ['user', 'operator', 'anonymous'],
  decide: ({ id, ownerId }, ctx) => ({
    events: [ctx.write.bk.card.create({ id: id as never, ownerId })],
    result: { id },
  }),
});

/** Opens a session under the id its caller names, or under a minted one. */
const bring = defineCommand(base, {
  ...named,
  input: shape({ id: field.string().optional(), ownerId: field.subject() }),
  *decide(input, ctx) {
    const id = (input.id ?? (yield* ctx.newId(entities.session))) as Id<'bk.session'>;
    return {
      events: [ctx.write.bk.session.create({ id, ownerId: input.ownerId, label: 'brought' })],
      result: { id },
    };
  },
});

/** A command of the backend scope that reads the user agent: its decision record keeps the request under the long-lived key of the principal's id. */
const stamp = defineCommand(base, {
  scope: 'backend',
  input: shape({ text: field.string() }),
  output: shape({ id: field.string() }),
  principal: 'operator',
  *decide(input, ctx) {
    const agent = ctx.request.userAgent;
    const id = yield* ctx.newId(entities.note);
    return {
      events: [ctx.write.bk.note.create({ id, text: agent === undefined ? 'none' : input.text })],
      result: { id },
    };
  },
});

/** A command of the tenant that reads the user agent: the same principal id, in the tenant this time. */
const touch = defineCommand(base, {
  input: shape({ sessionId: field.ref.own('session') }),
  principal: 'operator',
  *decide(input, ctx) {
    const agent = ctx.request.userAgent;
    const row = yield* ctx.load.bk.session.one({ where: { id: input.sessionId } });
    if (row === undefined) return [];
    return [ctx.write.bk.session.update(row, { label: agent === undefined ? 'none' : 'touched' })];
  },
});

const bk = defineModule(base, {
  actions: { enrol, open, keep, bring, stamp, touch },
  policies: {
    enrol: { operator: defineRule(base, enrol, { effect: 'allow', principal: 'operator' }) },
    open: { operator: defineRule(base, open, { effect: 'allow', principal: 'operator' }) },
    keep: {
      anyone: defineRule(base, keep, {
        effect: 'allow',
        principal: ['user', 'operator', 'anonymous'],
      }),
    },
    bring: {
      anyone: defineRule(base, bring, { effect: 'allow', principal: ['user', 'operator'] }),
    },
    stamp: { operator: defineRule(base, stamp, { effect: 'allow', principal: 'operator' }) },
    touch: { operator: defineRule(base, touch, { effect: 'allow', principal: 'operator' }) },
  },
});

/** Persons, the sessions they own and a backend command that a session's principal runs. */
export const backendApp = defineApp({ id: 'erasure-backend', modules: [bk] });
