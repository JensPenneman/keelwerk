import {
  defineApp,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  type Id,
  type PrincipalContext,
} from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
import { withTestResolver } from '../../src/harness/with-test-resolver.ts';
import { call, ok, testClock } from './support/core-actions-kit.ts';
import { boot, deploymentOf, type Kind } from './support/runtime-kit.ts';

const offer = defineEntity({
  prefix: 'offer',
  fields: {
    label: field.string(),
    price: field.decimal({ precision: 12, scale: 2 }),
    from: field.instant().optional(),
    parent: field.ref.own('offer').optional(),
    note: field.string().optional().maskable(),
    seller: field.subject().optional(),
    mail: field
      .string()
      .optional()
      .personal({ subject: 'seller', queries: ['eq'], normalize: 'email' }),
  },
});
const base = defineModuleBase({ id: 'shop', version: '0.1.0', entities: { offer } });
const claim = (ctx: PrincipalContext<'user'>, name: string) =>
  String(ctx.principal.claims[name] ?? '');
const shop = defineModule(base, {
  policies: {
    offer: {
      owner: defineRule(base, offer, {
        effect: 'allow',
        actions: ['*'],
        principal: 'user',
        where: (ctx) => ctx.principal.subject === 'owner',
      }),
      readers: defineRule(base, offer, {
        effect: 'allow',
        actions: ['read'],
        principal: 'user',
        where: () => ({ price: { gte: '5.00' } }),
      }),
      writers: defineRule(base, offer, {
        effect: 'allow',
        actions: ['write'],
        principal: 'user',
        check: () => ({ price: { lte: '200.00' } }),
      }),
      dear: defineRule(base, offer, {
        effect: 'deny',
        actions: ['read'],
        fields: ['note'],
        principal: 'user',
        where: (ctx) => ctx.principal.subject === 'clerk' && { price: { gt: '50.00' } },
        reason: 'The note of a dear offer is not shown.',
      }),
      closed: defineRule(base, offer, {
        effect: 'deny',
        actions: ['create'],
        principal: 'user',
        check: () => ({ mail: 'closed@acme.example' }),
        reason: 'The seller has closed.',
      }),
      limit: defineRule(base, offer, {
        effect: 'deny',
        actions: ['create', 'read'],
        principal: 'user',
        where: (ctx) => {
          const limit = claim(ctx, 'limit');
          return limit !== '' && { price: { gt: limit } };
        },
        reason: 'The offer is above the limit.',
      }),
      opening: defineRule(base, offer, {
        effect: 'deny',
        actions: ['read'],
        fields: ['note'],
        principal: 'user',
        where: (ctx) => {
          const from = claim(ctx, 'from');
          return from !== '' && { from: Temporal.Instant.from(from) };
        },
        reason: 'The note of an opening offer is not shown.',
      }),
      parts: defineRule(base, offer, {
        effect: 'deny',
        actions: ['read'],
        fields: ['note'],
        principal: 'user',
        where: (ctx) => {
          const parent = claim(ctx, 'parent');
          return parent !== '' && { parent: parent as Id<'shop.offer'> };
        },
        reason: 'The note of a part is not shown.',
      }),
    },
  },
});
const app = withTestResolver(defineApp({ id: 'shop-app', modules: [shop] }));

interface Row {
  readonly id: string;
  readonly price?: string;
  readonly note?: string;
}

async function opened(kind: Kind) {
  const clock = testClock();
  const runtime = await boot(deploymentOf(kind, { apps: [app] }), { clock: clock.clock });
  const backend = await runtime.control.createBackend({
    name: 'shop',
    app: 'shop-app',
    placement: 'main',
  });
  const tenant = await runtime.control.createTenant({ backendId: backend.id, name: 'acme' });
  const as = (subject: string, claims: Record<string, string> = {}) => {
    const carrier = testCarrier(
      { name: 'acme', id: tenant.id },
      testPrincipal(subject, { claims }),
    );
    return (action: string, input: unknown) =>
      call(runtime.invoker, carrier, `shop.offer.${action}`, input);
  };
  const owner = as('owner');
  /** Stores an offer as its owner; gives its id. */
  const stored = async (price: string, more: Record<string, unknown> = {}) =>
    String((await ok(owner('create', { label: price, price, note: 'n', ...more }))).id);
  /** The rows a get gives, by id. */
  const got = async (
    invoke: typeof owner,
    input: { readonly ids: readonly string[]; readonly asOf?: Temporal.Instant },
  ) => ((await ok(invoke('get', input))) as unknown as { list: readonly Row[] }).list;
  return { clock, as, owner, clerk: as('clerk'), stored, got };
}

const code = async (work: ReturnType<typeof call>) => {
  const outcome = await work;
  return outcome.ok ? 'ok' : outcome.error.code;
};

describe.each(['memory', 'pglite'] as const)(
  'a rule compares by the kind of a field, on %s',
  (kind) => {
    test('a check over a decimal judges a create, an update and the items of set by its value', {
      timeout: 90_000,
    }, async () => {
      const { clerk, stored } = await opened(kind);
      const id = await stored('150.00');
      const create = (price: string) => code(clerk('create', { label: price, price }));
      const update = (price: string) => code(clerk('update', { id, patch: { price } }));
      const set = await ok(
        clerk('set', {
          create: [
            { label: 'a', price: '1000.00' },
            { label: 'b', price: '99.00' },
          ],
        }),
      );
      expect({
        create: [await create('99.00'), await create('200.0'), await create('1000.00')],
        update: [await update('99.00'), await update('200.0'), await update('1000.00')],
        set: [
          (set.created as readonly unknown[]).length,
          (set.failed as readonly { code: string }[]).map((item) => item.code),
        ],
      }).toEqual({
        create: ['ok', 'ok', 'core.forbidden'],
        update: ['ok', 'ok', 'core.forbidden'],
        set: [1, ['core.forbidden']],
      });
    });

    test('a where over a decimal selects the row of an answer, of an earlier state and of changes by its value', {
      timeout: 90_000,
    }, async () => {
      const { clock, clerk, owner, stored, got } = await opened(kind);
      const answer = await ok(clerk('create', { label: 'ten', price: '10.00' }));
      const ten = await stored('10.00');
      const four = await stored('4.00');
      const asOf = clock.clock.now();
      const { state } = await ok(clerk('get', { ids: [] }));
      clock.advance({ seconds: 1 });
      await ok(owner('update', { id: ten, patch: { price: '4.00' } }));
      await ok(owner('update', { id: four, patch: { price: '3.00' } }));
      const earlier = await got(clerk, { ids: [ten, four], asOf });
      const changes = await ok(clerk('changes', { since: state }));
      expect({
        answer: answer.price,
        earlier: earlier.map((row) => row.id === ten),
        archived: changes.archived,
      }).toEqual({ answer: '10.00', earlier: [true], archived: [ten] });
    });

    test('a field deny over a decimal masks the field by its value', {
      timeout: 90_000,
    }, async () => {
      const { clerk, stored, got } = await opened(kind);
      const ids = [await stored('9.00'), await stored('50.0'), await stored('100.00')];
      const notes = new Map(
        (await got(clerk, { ids })).map((row) => [row.id, row.note ?? 'masked']),
      );
      expect(ids.map((id) => notes.get(id))).toEqual(['n', 'n', 'masked']);
    });

    test('a plain decimal is one limit for a create and for a read, any other value ends the call', {
      timeout: 90_000,
    }, async () => {
      const { as, stored } = await opened(kind);
      await stored('40.00');
      await stored('60.00');
      const answers = async (limit: string) => {
        const clerk = as('clerk', { limit });
        const create = (price: string) => code(clerk('create', { label: price, price }));
        const page = await clerk('query', { total: true });
        return [await create('60.00'), page.ok ? page.value.total : page.error.code];
      };
      for (const limit of ['50', '50.', '+50', '050', '50.000', '49.99999']) {
        expect([limit, ...(await answers(limit))]).toEqual([limit, 'core.forbidden', 1]);
      }
      for (const limit of ['5e1', ' 50', '50 ', '5_0', 'NaN', 'Infinity', 'fifty']) {
        expect([limit, ...(await answers(limit))]).toEqual([
          limit,
          'core.internal',
          'core.internal',
        ]);
      }
    });

    test('a personal text compares by its normaliser', { timeout: 90_000 }, async () => {
      const { clerk } = await opened(kind);
      const create = (mail: string) =>
        code(
          clerk('create', {
            label: mail,
            price: '10.00',
            seller: '01a2a851-0f81-7052-bbcc-5fa6c22ddf5e',
            mail,
          }),
        );
      expect({
        same: await create('closed@acme.example'),
        cased: await create('Closed@ACME.example'),
        other: await create('open@acme.example'),
      }).toEqual({ same: 'core.forbidden', cased: 'core.forbidden', other: 'ok' });
    });

    test('an instant compares at the millisecond it is stored with, a reference in any letter case', {
      timeout: 90_000,
    }, async () => {
      const { as, stored, got } = await opened(kind);
      const root = await stored('10.00');
      const from = '2026-01-01T10:00:00.123456Z';
      const id = await stored('10.00', { from: Temporal.Instant.from(from), parent: root });
      const note = async (claims: Record<string, string>) =>
        (await got(as('reader', claims), { ids: [id] })).map((row) => row.note ?? 'masked');
      expect({
        instant: await note({ from }),
        other: await note({ from: '2026-01-01T10:00:00.124Z' }),
        parent: await note({ parent: root.toUpperCase() }),
      }).toEqual({ instant: ['masked'], other: ['n'], parent: ['masked'] });
    });
  },
);
