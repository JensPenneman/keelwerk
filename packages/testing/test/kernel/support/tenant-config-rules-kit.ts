import {
  defineApp,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineRule,
  field,
  shape,
} from '@keelwerk/core';
import { onTestFinished } from 'vitest';
import { startTestRuntime } from '../../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../../src/harness/test-carrier.ts';
import { type TestPrincipal, testPrincipal } from '../../../src/harness/test-principal.ts';
import type { TestRuntimeOptions } from '../../../src/harness/test-runtime-options.ts';
import { tenantAddress } from '../../../src/replay/tenant-address.ts';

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

type Booted = Awaited<ReturnType<typeof bootRules>>;
const codeOf = (outcome: Awaited<ReturnType<Booted['call']>>) =>
  outcome.ok ? 'ok' : outcome.error.code;

type Ctx = { readonly scope: { readonly tenantId: string } };

const shut = { effect: 'deny', actions: ['set'], reason: 'Not now.' };
const refused = 'core.forbidden';

/**
 * Boots that app with a tenant `acme`: `call` invokes as Ada unless told otherwise, `greeting` reads
 * the setting, `notice` the revision of the tenant's notice row and the events of its stream.
 */
export async function bootRules(
  specs: Readonly<Record<string, object>>,
  options: Pick<TestRuntimeOptions, 'external'> = {},
) {
  const runtime = await startTestRuntime(appWith(specs), { tenants: ['acme'], ...options });
  onTestFinished(() => runtime.stop());
  const call = (
    action: string,
    input: unknown,
    principal: TestPrincipal = testPrincipal('ada'),
    commandId?: string,
  ) =>
    runtime.invoker.invoke({
      action,
      input,
      carrier: testCarrier(runtime.tenants.acme, principal),
      requestId: crypto.randomUUID(),
      signal: new AbortController().signal,
      ...(commandId === undefined ? {} : { commandId }),
    });
  const greeting = async () => {
    const outcome = await call('knobs.peek', {});
    if (!outcome.ok) throw outcome.error;
    return (outcome.value as { greeting: string }).greeting;
  };
  const notice = async () => {
    const descriptor = runtime.app.registry.entities.get('knobs.config')?.descriptor;
    if (descriptor === undefined) throw new Error('knobs.config is not registered');
    const { namespace, scope } = tenantAddress(runtime, 'acme');
    return runtime.adapter.unit(namespace, scope, async (unit) => ({
      revision: (await unit.rows.find(descriptor, {})).rows[0]?.revision,
      events: (
        await unit.events.readStream({ type: 'knobs.config', id: runtime.tenants.acme.id })
      ).map((event) => event.type),
    }));
  };
  return { call, greeting, notice };
}

/** Sets in a row, the first by the first principal and so on: each answer, then the setting peek reads. */
export async function setsBy(runtime: Booted, principals: readonly TestPrincipal[]) {
  const answers: string[] = [];
  for (const [index, principal] of principals.entries()) {
    const values = { greeting: ['once', 'twice', 'thrice'][index] };
    answers.push(codeOf(await runtime.call('knobs.config.set', { values }, principal)));
  }
  return { answers, greeting: await runtime.greeting() };
}

/** Three sets in a row by Ada: each answer, then the setting peek reads. */
export function threeSets(runtime: Booted) {
  const ada = testPrincipal('ada');
  return setsBy(runtime, [ada, ada, ada]);
}

/** A get before any set, one set, and a get after it: the two answers of the gets. */
export async function getAroundSet(runtime: Booted) {
  const before = codeOf(await runtime.call('knobs.config.get', {}));
  await runtime.call('knobs.config.set', { values: { greeting: 'once' } });
  return [before, codeOf(await runtime.call('knobs.config.get', {}))];
}

export const open = { effect: 'allow', actions: ['get', 'set'], principal: 'user' };

/**
 * The rules of the table, each with the answers of three sets and the setting after them. Every set
 * is a change of the notice row: the first from the start row (`fields` empty, revision 0), a later
 * one from the stored row; the row a set leaves has the next revision and version.
 */
export const setCases: readonly (readonly [
  string,
  Readonly<Record<string, object>>,
  readonly string[],
  string,
])[] = [
  [
    'an allow whose where tests the row and whose check holds always',
    {
      open: {
        ...open,
        actions: ['set'],
        where: () => ({ revision: { gt: 5 } }),
        check: () => true,
      },
    },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow whose where tests the row and whose check is the empty condition',
    {
      open: {
        ...open,
        actions: ['set'],
        where: () => ({ revision: { gt: 5 } }),
        check: () => ({}),
      },
    },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow whose where holds for the stored row and not for the new one',
    {
      open: {
        ...open,
        actions: ['set'],
        where: () => ({ revision: { lt: 2 } }),
        check: () => true,
      },
    },
    ['ok', 'ok', refused],
    'twice',
  ],
  [
    'an allow whose where holds for no row and whose check holds always',
    { open: { ...open, actions: ['set'], where: () => false, check: () => true } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow whose where alone holds for the stored row',
    { open: { ...open, actions: ['set'], where: () => ({ revision: { lt: 2 } }) } },
    ['ok', 'ok', refused],
    'twice',
  ],
  [
    'an allow whose where tests the row before the set and whose check the row after it',
    {
      open: {
        ...open,
        actions: ['set'],
        where: () => ({ revision: { lt: 2 } }),
        check: () => ({ revision: { lt: 2 } }),
      },
    },
    ['ok', refused, refused],
    'once',
  ],
  [
    'an allow whose where holds for the start row alone',
    { open: { ...open, actions: ['set'], where: () => ({ revision: 0 }) } },
    ['ok', refused, refused],
    'once',
  ],
  [
    'an allow whose where never holds for the start row',
    { open: { ...open, actions: ['set'], where: () => ({ revision: { gt: 0 } }) } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow whose check tests the new row',
    { open: { ...open, check: () => ({ revision: { lt: 2 } }) } },
    ['ok', refused, refused],
    'once',
  ],
  [
    'an allow whose check tests the version the set writes',
    { open: { ...open, actions: ['set'], check: () => ({ version: { lt: 4 } }) } },
    ['ok', 'ok', refused],
    'twice',
  ],
  [
    'an allow whose where tests the row and that has no check',
    { open: { ...open, where: () => ({ revision: { gt: 5 } }) } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow that lists both fields a set changes',
    { open: { ...open, actions: ['set'], fields: ['fields', 'revision'] } },
    ['ok', 'ok', 'ok'],
    'thrice',
  ],
  [
    'an allow that lists the revision alone',
    { open: { ...open, actions: ['set'], fields: ['revision'] } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'an allow that lists the members alone',
    { open: { ...open, actions: ['set'], fields: ['fields'] } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'a deny whose where tests the stored row',
    { open, shut: { ...shut, where: () => ({ revision: { gt: 1 } }) } },
    ['ok', 'ok', refused],
    'twice',
  ],
  [
    'a deny that lists the revision',
    { open, shut: { ...shut, fields: ['revision'] } },
    [refused, refused, refused],
    'hello',
  ],
  [
    'a deny whose check tests the new row',
    { open, shut: { ...shut, check: () => ({ revision: { gt: 2 } }) } },
    ['ok', 'ok', refused],
    'twice',
  ],
  [
    'a deny whose where tests the stored row and whose check the new one',
    {
      open,
      shut: {
        ...shut,
        where: () => ({ revision: { gt: 0 } }),
        check: () => ({ revision: { gt: 2 } }),
      },
    },
    ['ok', 'ok', refused],
    'twice',
  ],
];

/** The rules of `config.get`, each with its answer before any set (on the start row) and after one. */
export const getCases: readonly (readonly [
  string,
  Readonly<Record<string, object>>,
  readonly string[],
])[] = [
  [
    'an allow whose where tests the row',
    { open: { ...open, where: () => ({ revision: { gt: 5 } }) } },
    [refused, refused],
  ],
  [
    'an allow whose where holds once a set is stored',
    {
      open: { ...open, actions: ['get'], where: () => ({ revision: { gt: 0 } }) },
      write: { ...open, actions: ['set'] },
    },
    [refused, 'ok'],
  ],
  [
    'a deny whose where tests the row',
    { open, shut: { ...shut, actions: ['get'], where: () => ({ revision: { gt: 0 } }) } },
    ['ok', refused],
  ],
  [
    'a deny of get that covers every row and has a check',
    { open, shut: { ...shut, actions: ['get'], check: () => true } },
    [refused, refused],
  ],
  [
    'an allow whose where holds for the start row alone',
    {
      open: { ...open, actions: ['get'], where: () => ({ revision: 0 }) },
      write: { ...open, actions: ['set'] },
    },
    ['ok', refused],
  ],
  [
    'an allow whose where names the id in upper case',
    { open: { ...open, where: (ctx: Ctx) => ({ id: ctx.scope.tenantId.toUpperCase() }) } },
    ['ok', 'ok'],
  ],
];
