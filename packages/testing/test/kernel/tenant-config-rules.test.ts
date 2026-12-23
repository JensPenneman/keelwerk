import {
  defineApp,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineRule,
  field,
  shape,
} from '@keelwerk/core';
import { describe, expect, onTestFinished, test } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { type TestPrincipal, testPrincipal } from '../../src/harness/test-principal.ts';

/** An app whose module `knobs` has a configuration and exactly the given rules on its `config` entity. */
function appWith(specs: Readonly<Record<string, object>>) {
  const base = defineModuleBase({
    id: 'knobs',
    version: '0.1.0',
    config: shape({ greeting: field.string().default('hello') }),
    configAccess: { level: 'tenant', edit: 'policy' },
  });
  const peek = defineQuery(base, {
    input: shape({}),
    output: shape({ greeting: field.string() }),
    principal: 'user',
    read: (_input, ctx) => ({ greeting: ctx.config.greeting }),
  });
  const config = Object.fromEntries(
    Object.entries(specs).map(([name, spec]) => [
      name,
      defineRule(base, base.entities.config, spec as never),
    ]),
  );
  const knobs = defineModule(base, {
    actions: { peek },
    policies: {
      peek: { open: defineRule(base, peek, { effect: 'allow', principal: 'user' }) },
      config: config as never,
    },
  });
  return defineApp({ id: 'tenant-config-rules', modules: [knobs] as const });
}

async function boot(specs: Readonly<Record<string, object>>) {
  const runtime = await startTestRuntime(appWith(specs), { tenants: ['acme'] });
  onTestFinished(() => runtime.stop());
  const call = (action: string, input: unknown, principal: TestPrincipal = testPrincipal('ada')) =>
    runtime.invoker.invoke({
      action,
      input,
      carrier: testCarrier(runtime.tenants.acme, principal),
      requestId: crypto.randomUUID(),
      signal: new AbortController().signal,
    });
  const greeting = async () => {
    const outcome = await call('knobs.peek', {});
    if (!outcome.ok) throw outcome.error;
    return (outcome.value as { greeting: string }).greeting;
  };
  return { call, greeting };
}

const open = { effect: 'allow', actions: ['get', 'set'], principal: 'user' };

describe('a rule on the config entity decides on the caller alone (G10)', () => {
  test.each([
    [
      'an allow whose check tests the row',
      { open: { ...open, check: () => ({ revision: { lt: 2 } }) } },
    ],
    [
      'an allow whose where tests the row',
      { open: { ...open, where: () => ({ revision: { gt: 5 } }) } },
    ],
    ['an allow that lists fields', { open: { ...open, actions: ['set'], fields: ['revision'] } }],
    [
      'a deny whose where tests the row',
      {
        open,
        shut: {
          effect: 'deny',
          actions: ['set'],
          reason: 'Not now.',
          where: () => ({ revision: { gt: 5 } }),
        },
      },
    ],
  ])('%s refuses every set before anything is stored', async (_name, specs) => {
    const runtime = await boot(specs);
    for (const greeting of ['once', 'twice']) {
      const outcome = await runtime.call('knobs.config.set', { values: { greeting } });
      expect(outcome.ok ? 'ok' : outcome.error.code).toBe('core.forbidden');
    }
    expect(await runtime.greeting()).toBe('hello');
  });

  test('an allow whose where tests the row refuses the read too', async () => {
    const runtime = await boot({ open: { ...open, where: () => ({ revision: { gt: 5 } }) } });
    const outcome = await runtime.call('knobs.config.get', {});
    expect(outcome.ok ? 'ok' : outcome.error.code).toBe('core.forbidden');
  });

  test('a where that decides on the principal alone allows the one it holds for', async () => {
    const runtime = await boot({
      open: {
        ...open,
        where: (ctx: { principal: { claims: Record<string, unknown> } }) =>
          ctx.principal.claims.admin === true,
      },
    });
    const admin = testPrincipal('ada', { claims: { admin: true } });
    const refused = await runtime.call('knobs.config.set', { values: { greeting: 'no' } });
    expect(refused.ok ? 'ok' : refused.error.code).toBe('core.forbidden');
    const allowed = await runtime.call('knobs.config.set', { values: { greeting: 'yes' } }, admin);
    expect(allowed).toMatchObject({ ok: true, value: { fields: ['greeting'] } });
    const second = await runtime.call('knobs.config.set', { values: { greeting: 'again' } }, admin);
    expect(second.ok).toBe(true);
    expect(await runtime.greeting()).toBe('again');
  });
});
