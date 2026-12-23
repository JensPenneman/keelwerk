import {
  defineApp,
  defineFlag,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineRule,
  field,
  shape,
} from '@keelwerk/core';
import { expect, onTestFinished, test } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
import { setFlag } from './support/targeting-kit.ts';

const base = defineModuleBase({
  id: 'knobs',
  version: '0.1.0',
  config: shape({ greeting: field.string().default('hello') }),
  configAccess: { level: 'tenant', edit: 'policy' },
  flags: {
    lock: defineFlag({
      kind: 'boolean',
      default: false,
      level: 'tenant',
      purpose: 'release',
      expires: '2027-06-30',
    }),
  },
});
const peek = defineQuery(base, {
  input: shape({}),
  output: shape({ greeting: field.string() }),
  principal: 'user',
  read: (_input, ctx) => ({ greeting: ctx.config.greeting }),
});
const knobs = defineModule(base, {
  actions: { peek },
  policies: {
    peek: { open: defineRule(base, peek, { effect: 'allow', principal: 'user' }) },
    config: {
      open: defineRule(base, base.entities.config, {
        effect: 'allow',
        actions: ['get', 'set'],
        principal: 'user',
      }),
      lock: defineRule(base, base.entities.config, {
        effect: 'deny',
        actions: ['set'],
        principal: 'user',
        check: (ctx) => ctx.flags.knobs?.lock === true,
        reason: 'Locked.',
      }),
    },
  },
});
const app = defineApp({ id: 'tenant-config-flags', modules: [knobs] as const });

test('a deny whose check reads a flag set on refuses the set before its values are stored', async () => {
  const runtime = await startTestRuntime(app, { operators: true, tenants: ['acme'] });
  onTestFinished(() => runtime.stop());
  const set = await setFlag(runtime, {
    key: 'knobs.lock',
    targeting: { enabled: true, rules: [], fallthrough: { value: true } },
    reason: 'lock',
  });
  expect(set).toMatchObject({ ok: true });
  const call = (action: string, input: unknown) =>
    runtime.invoker.invoke({
      action,
      input,
      carrier: testCarrier(runtime.tenants.acme, testPrincipal('ada')),
      requestId: crypto.randomUUID(),
      commandId: crypto.randomUUID(),
      signal: new AbortController().signal,
    });
  const outcome = await call('knobs.config.set', { values: { greeting: 'no' } });
  expect({
    answer: outcome.ok ? 'ok' : outcome.error.code,
    peeked: await call('knobs.peek', {}),
  }).toMatchObject({
    answer: 'core.forbidden',
    peeked: { ok: true, value: { greeting: 'hello' } },
  });
});
