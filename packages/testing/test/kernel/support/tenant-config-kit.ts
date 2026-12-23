import { readFileSync } from 'node:fs';
import {
  defineApp,
  defineCommand,
  defineModule,
  defineModuleBase,
  defineQuery,
  defineReaction,
  defineRule,
  field,
  quota,
  shape,
} from '@keelwerk/core';
import { expect, onTestFinished } from 'vitest';
import { startTestRuntime } from '../../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../../src/harness/test-principal.ts';
import type { TestRuntimeOptions } from '../../../src/harness/test-runtime-options.ts';
import { tenantAddress } from '../../../src/replay/tenant-address.ts';

const configShape = shape({
  greeting: field.string().default('hello'),
  signingKey: field.secret().optional(),
});

/** Every notice the reactions saw, and whether the second step (the reaction) is to fail. */
const seen: { module: string; tenant: string; data: unknown }[] = [];
const failing = { on: false };

function configModule<const Id extends string>(id: Id, ruled: boolean) {
  const base = defineModuleBase({
    id,
    version: '0.1.0',
    config: configShape,
    configAccess: { level: 'tenant', edit: 'policy' },
    ...(id === 'knobs' ? { quotas: { noteBytes: quota.bytes().default('1MiB') } } : {}),
  });
  const peek = defineQuery(base, {
    input: shape({}),
    output: shape({ greeting: field.string() }),
    principal: 'user',
    read: (_input, ctx) => ({ greeting: ctx.config.greeting }),
  });
  const ping = defineCommand(base, {
    input: shape({}),
    output: shape({}),
    principal: 'user',
    decide: () => ({ events: [], result: {} }),
  });
  const onChanged = defineReaction(base, {
    on: `${id}.config.changed`,
    timing: 'inline',
    react: (event) => {
      if (failing.on) throw new Error('the second step failed');
      seen.push({ module: id, tenant: event.stream.id, data: event.data });
      return { events: [] };
    },
  });
  const open = defineRule(
    base,
    base.entities.config as never,
    {
      effect: 'allow',
      actions: ['get', 'set'],
      principal: 'user',
    } as never,
  );
  return defineModule(base, {
    actions: { peek, ping },
    reactions: { onChanged },
    policies: {
      peek: { open: defineRule(base, peek, { effect: 'allow', principal: 'user' }) },
      ping: { open: defineRule(base, ping, { effect: 'allow', principal: 'user' }) },
      ...(ruled ? { config: { open } } : {}),
    },
  });
}

const knobs = configModule('knobs', true);
const shopKnobs = configModule('shop-knobs', true);
const locked = configModule('locked', false);
const app = defineApp({
  id: 'tenant-config-app',
  modules: [knobs, shopKnobs, locked] as const,
});

const fixed = Temporal.Instant.from('2026-12-01T08:00:00Z');
const ada = testPrincipal('ada');
const commandId = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;

export async function boot(options: TestRuntimeOptions = {}) {
  const runtime = await startTestRuntime(app, {
    tenants: ['acme', 'globex'],
    clock: { now: () => fixed },
    ...options,
  });
  onTestFinished(() => runtime.stop());
  return runtime;
}

export type Booted = Awaited<ReturnType<typeof boot>>;
export type TenantName = 'acme' | 'globex';
export type Outcome = Awaited<ReturnType<Booted['invoker']['invoke']>>;

export function call(
  runtime: Booted,
  tenant: TenantName,
  action: string,
  input: unknown,
  id?: string,
): Promise<Outcome> {
  return runtime.invoker.invoke({
    action,
    input,
    carrier: testCarrier(runtime.tenants[tenant], ada),
    requestId: crypto.randomUUID(),
    signal: new AbortController().signal,
    ...(id === undefined ? {} : { commandId: id }),
  });
}

export const setOf = (
  runtime: Booted,
  tenant: TenantName,
  module: string,
  values: Record<string, unknown>,
  id?: string,
) => call(runtime, tenant, `${module}.config.set`, { values }, id);

/** The value of a call that must have succeeded. */
export function okValue(outcome: Outcome): unknown {
  if (!outcome.ok) throw outcome.error;
  return outcome.value;
}

/** The error of a call that must have failed. */
export function errorOf(outcome: Outcome) {
  if (outcome.ok) throw new Error('the call was to fail');
  return outcome.error;
}

export async function greetingOf(runtime: Booted, tenant: TenantName, module = 'knobs') {
  return (okValue(await call(runtime, tenant, `${module}.peek`, {})) as { greeting: string })
    .greeting;
}

/** Every core.tenantConfig row with the events of its stream, straight from the control store, sorted by slot. */
export async function controlRows(runtime: Booted) {
  const descriptor = runtime.app.registry.entities.get('core.tenantConfig')?.descriptor;
  if (descriptor === undefined) throw new Error('core.tenantConfig is not registered');
  const { adapter, namespace } = runtime.control;
  return adapter.unit(namespace, { level: 'deployment' }, async (unit) => {
    const { rows } = await unit.rows.find(descriptor, { includeArchived: true });
    return Promise.all(
      rows
        .toSorted((a, b) => String(a.slot).localeCompare(String(b.slot)))
        .map(async (row) => ({
          row,
          events: await unit.events.readStream({ type: 'core.tenantConfig', id: String(row.id) }),
        })),
    );
  });
}

/** The one core.tenantConfig row there is. */
export async function onlyRow(runtime: Booted) {
  const rows = await controlRows(runtime);
  const [row] = rows;
  if (rows.length !== 1 || row === undefined) {
    throw new Error(`one core.tenantConfig row was expected, ${rows.length} found`);
  }
  return row;
}

/** The events of a tenant's notice stream of a module, from the tenant's namespace. */
export function noticeEvents(runtime: Booted, tenant: TenantName, module = 'knobs') {
  const { namespace, scope } = tenantAddress(runtime, tenant);
  return runtime.adapter.unit(namespace, scope, (unit) =>
    unit.events.readStream({ type: `${module}.config`, id: runtime.tenants[tenant].id }),
  );
}

export const changedOf = (module: string) => seen.filter((one) => one.module === module);

/** A value as JSON text, a position as its digits. */
export function text(value: unknown): string {
  return JSON.stringify(value, (_key, member: unknown) =>
    typeof member === 'bigint' ? String(member) : member,
  );
}

/** A value as JSON text would carry it, the ids and the random parts of a sealed text replaced by names. */
export function plain(value: unknown, ids: ReadonlyMap<string, string>): unknown {
  return JSON.parse(
    JSON.stringify(value, (_key, member: unknown) =>
      typeof member === 'string'
        ? [...ids]
            .reduce((text, [id, name]) => text.replaceAll(id, name), member)
            .replace(/^(kwc1(?:\.[^.]+){5})\.[^.]+\.[^.]+$/, '$1.NONCE.CIPHER')
        : member,
    ),
  );
}

export function golden(name: string, value: unknown): void {
  const path = new URL(`../golden/${name}.json`, import.meta.url);
  expect(value).toEqual(JSON.parse(readFileSync(path, 'utf8')));
}

/** Clears what the reactions saw; called by `beforeEach` of each test file. */
export function resetKit(): void {
  seen.length = 0;
  failing.on = false;
}

export { commandId, failing, seen };
