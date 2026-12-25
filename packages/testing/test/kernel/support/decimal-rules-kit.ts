import {
  defineApp,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  type PrincipalContext,
} from '@keelwerk/core';
import { onTestFinished } from 'vitest';
import { startTestRuntime } from '../../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../../src/harness/test-principal.ts';
import type { TestRuntimeOptions } from '../../../src/harness/test-runtime-options.ts';
import { call, ok } from './core-actions-kit.ts';

const bill = defineEntity({
  prefix: 'bill',
  fields: {
    label: field.string(),
    payer: field.subject().optional(),
    price: field.decimal({ precision: 12, scale: 2 }).optional(),
    fee: field
      .decimal({ precision: 12, scale: 2 })
      .optional()
      .personal({ subject: 'payer', queries: ['eq'] }),
    note: field.string().optional().maskable(),
  },
});
const base = defineModuleBase({ id: 'shop', version: '0.1.0', entities: { bill } });

/** The value a caller of this name carries for the rule; false for every other caller. */
const carried = (ctx: PrincipalContext<'user'>, subject: string) =>
  ctx.principal.subject === subject && String(ctx.principal.claims.value);

const shop = defineModule(base, {
  policies: {
    bill: {
      full: defineRule(base, bill, {
        effect: 'allow',
        actions: ['*'],
        principal: 'user',
        where: (ctx) => ['owner', 'denied', 'masked'].includes(ctx.principal.subject),
      }),
      price: defineRule(base, bill, {
        effect: 'allow',
        actions: ['read'],
        principal: 'user',
        where: (ctx) => {
          const value = carried(ctx, 'price');
          return value !== false && { price: value };
        },
      }),
      fee: defineRule(base, bill, {
        effect: 'allow',
        actions: ['read'],
        principal: 'user',
        where: (ctx) => {
          const value = carried(ctx, 'fee');
          return value !== false && { fee: value };
        },
      }),
      listed: defineRule(base, bill, {
        effect: 'allow',
        actions: ['read'],
        principal: 'user',
        where: (ctx) => {
          const value = carried(ctx, 'listed');
          return value !== false && { fee: { in: ['7', value] } };
        },
      }),
      denied: defineRule(base, bill, {
        effect: 'deny',
        actions: ['read'],
        principal: 'user',
        where: (ctx) => {
          const value = carried(ctx, 'denied');
          return value !== false && { fee: value };
        },
        reason: 'The bill is closed.',
      }),
      masked: defineRule(base, bill, {
        effect: 'deny',
        actions: ['read'],
        fields: ['note'],
        principal: 'user',
        where: (ctx) => {
          const value = carried(ctx, 'masked');
          return value !== false && { fee: value };
        },
        reason: 'The note is not shown.',
      }),
    },
  },
});
const app = defineApp({ id: 'shop-app', modules: [shop] });

interface Page {
  readonly items: readonly { readonly label: string; readonly note?: string }[];
  readonly total: number;
}

/** The rule values of the cases, each with the bill it equals. */
export const decimalValues: readonly (readonly [value: string, label: string | null])[] = [
  ['10', 'ten'],
  ['10.', 'ten'],
  ['10.0', 'ten'],
  ['10.00', 'ten'],
  ['10.000', 'ten'],
  ['+10', 'ten'],
  ['010', 'ten'],
  ['.5', 'half'],
  ['-1.5', 'minus'],
  ['-0', 'zero'],
  ['10.001', null],
  ['99999999999999', null],
];

/**
 * Stores six bills and gives, per rule value, what each rule selects. The database judges an allow
 * over a plain and over a personal decimal, an `in` and a deny, each with its total; the process
 * judges the masked note.
 */
export async function decimalAnswers(options: Pick<TestRuntimeOptions, 'adapter' | 'external'>) {
  const runtime = await startTestRuntime(app, { tenants: ['acme'], ...options });
  onTestFinished(() => runtime.stop());
  const as = (subject: string, action: string, input: unknown, value = '') => {
    const principal = testPrincipal(subject, { claims: { value } });
    const carrier = testCarrier(runtime.tenants.acme, principal);
    return ok(call(runtime.invoker, carrier, `shop.bill.${action}`, input));
  };
  const payer = '01a2a851-0f81-7052-bbcc-5fa6c22ddf5e';
  const amounts = { ten: '10.00', half: '0.50', minus: '-1.50', zero: '0.00', other: '12.50' };
  for (const [label, amount] of Object.entries(amounts)) {
    await as('owner', 'create', { label, payer, price: amount, fee: amount, note: 'n' });
  }
  await as('owner', 'create', { label: 'none', payer, note: 'n' });
  const labels = [...Object.keys(amounts), 'none'];
  const page = async (subject: string, value: string) =>
    (await as(subject, 'query', { total: true }, value)) as unknown as Page;
  return async (value: string) => {
    const selected = async (subject: string) => {
      const { items, total } = await page(subject, value);
      return [...items.map((item) => item.label), total];
    };
    const denied = await page('denied', value);
    const shown = denied.items.map((item) => item.label);
    const masked = (await page('masked', value)).items.filter((item) => item.note === undefined);
    return {
      price: await selected('price'),
      fee: await selected('fee'),
      listed: await selected('listed'),
      denied: [...labels.filter((label) => !shown.includes(label)), labels.length - denied.total],
      masked: [...masked.map((item) => item.label), masked.length],
    };
  };
}

/** The one answer every rule gives for a value: the bill it equals, and how many. */
export function decimalAnswer(label: string | null) {
  const one = label === null ? [0] : [label, 1];
  return { price: one, fee: one, listed: one, denied: one, masked: one };
}
