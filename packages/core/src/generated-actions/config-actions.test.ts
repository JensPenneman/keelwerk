import { describe, expect, test } from 'vitest';
import { context, rule } from '../../test/authorization/fixtures.ts';
import { appOf, makeModule } from '../../test/registry-kit.ts';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import { buildRegistry } from '../registry/build-registry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import { configGet } from './config-get.ts';
import { configSet } from './config-set.ts';
import type { GeneratedReadInput } from './generated-read-input.ts';
import { registerGeneratedActions } from './register-generated-actions.ts';
import { runGeneratedRead } from './run-generated-read.ts';

const configAccess = { level: 'tenant', edit: 'policy' } as const;
const config = shape({
  greeting: field.string().default('hello'),
  apiKey: field.secret().optional(),
});
const knobs = makeModule({ id: 'knobs', config, configAccess });
const plain = makeModule({ id: 'plain', configAccess, entities: {} });
const registry = buildRegistry(appOf([knobs, plain]));
const entry = registry.entities.get('knobs.config') as EntityEntry;
const secret = 'kwc1.made-up-backend.made-up-tenant.knobs.apiKey.1.nonce.cipher';

function readOf(values: unknown): GeneratedReadInput {
  return {
    entry,
    registry,
    action: registry.actions.get('knobs.config.get') as ActionEntry,
    rules: [rule({ id: 'knobs.config.open', effect: 'allow', entity: 'knobs.config' })],
    principal: context().principal,
    scope: { level: 'tenant', backendId: 'b', tenantId: 't' },
    tokens: {},
    transport: null,
    config: (module: string) => (module === 'knobs' ? values : undefined),
  } as unknown as GeneratedReadInput;
}

describe('the registry mounts the config actions (G10)', () => {
  test('the registry mounts <m>.config.get as a tenant query and <m>.config.set as a tenant command', () => {
    const get = registry.actions.get('knobs.config.get');
    const set = registry.actions.get('knobs.config.set');
    expect(entry.generated).toEqual(['configGet', 'configSet']);
    expect(get).toMatchObject({
      kind: 'query',
      name: 'get',
      generated: 'configGet',
      scope: 'tenant',
      idempotent: true,
    });
    expect(set).toMatchObject({
      kind: 'command',
      name: 'set',
      generated: 'configSet',
      scope: 'tenant',
      idempotent: false,
    });
    expect(get?.entity).toBe('knobs.config');
    expect(entry.config).toBe(config);
  });

  test('a module without a config shape mounts none', () => {
    expect(registry.entities.has('plain.config')).toBe(false);
    expect([...registry.actions.keys()].filter((ref) => ref.startsWith('plain.'))).toEqual([]);
    expect(registry.actions.has('knobs.config.query')).toBe(false);
  });
});

describe('configGet', () => {
  test('configGet answers the config with secrets withheld', async () => {
    const answer = await configGet(readOf({ greeting: 'hi there', apiKey: { ref: secret } }));
    expect(answer).toEqual({ values: { greeting: 'hi there', apiKey: 'kw:withheld' } });
    expect(JSON.stringify(answer)).not.toContain(secret);
  });

  test('an unset secret is not shown as withheld', async () => {
    expect(await configGet(readOf({ greeting: 'hi' }))).toEqual({ values: { greeting: 'hi' } });
  });

  test('a read without a config is internal', async () => {
    const { config: _config, ...without } = readOf({});
    await expect(configGet(without as GeneratedReadInput)).rejects.toMatchObject({
      kind: 'internal',
    });
    await expect(configGet(readOf(undefined))).rejects.toMatchObject({ kind: 'internal' });
  });

  test('a read of an entity without a config shape is internal', async () => {
    const { config: _shape, ...bare } = entry;
    await expect(configGet({ ...readOf({ greeting: 'x' }), entry: bare })).rejects.toMatchObject({
      kind: 'internal',
    });
  });

  test('runGeneratedRead hands the scope config to the read', async () => {
    const scope = { level: 'tenant', backendId: 'b', tenantId: 't' } as const;
    const answer = await runGeneratedRead({
      registry,
      adapter: {
        unit: (_namespace: unknown, _scope: unknown, work: (unit: unknown) => unknown) =>
          work({ scope, events: { head: async () => undefined } }),
      } as never,
      namespace: {} as never,
      scope,
      keys: { derive: async () => new Uint8Array(32) } as never,
      action: registry.actions.get('knobs.config.get') as ActionEntry,
      input: {},
      principal: context().principal,
      rules: [rule({ id: 'knobs.config.open', effect: 'allow', entity: 'knobs.config' })],
      config: () => ({ greeting: 'from the scope' }),
    });
    expect(answer).toEqual({ values: { greeting: 'from the scope' } });
  });

  test('the registered actions are the config read and the config handler', () => {
    const { reads, handlers } = registerGeneratedActions();
    expect(reads.configGet).toBe(configGet);
    expect(handlers.configSet).toBe(configSet);
  });
});

interface Fake {
  readonly calls: unknown[];
  readonly loaded: string[];
  readonly ctx: unknown;
}

function fake(scope: unknown, row: unknown): Fake {
  const calls: unknown[] = [];
  const loaded: string[] = [];
  const ctx = {
    scope,
    load: {
      knobs: {
        config: {
          byId(id: string) {
            loaded.push(id);
            return { [Symbol.iterator]: () => ({ next: () => ({ done: true, value: row }) }) };
          },
        },
      },
    },
    write: {
      knobs: {
        config: {
          create: (values: unknown) => {
            calls.push(['create', values]);
            return 'created-draft';
          },
          update: (target: unknown, patch: unknown) => {
            calls.push(['update', target, patch]);
            return 'updated-draft';
          },
        },
      },
    },
  };
  return { calls, loaded, ctx };
}

function decide(input: unknown, ctx: unknown): { events: unknown[]; result: unknown } {
  const run = (configSet(entry) as unknown as (a: unknown, b: unknown) => Generator)(input, ctx);
  const step = run.next();
  if (!step.done) throw new Error('the decide asked for something');
  return step.value as { events: unknown[]; result: unknown };
}

const tenant = { level: 'tenant', backendId: 'b', tenantId: 'tenant-from-scope' };

describe('the decide of configSet', () => {
  test('no row creates the notice under the tenant id at revision 0 and then changes it to revision 1, fields sorted', () => {
    const { calls, loaded, ctx } = fake(tenant, undefined);
    const out = decide({ values: { zeta: 1, alpha: 2 } }, ctx);
    expect(loaded).toEqual(['tenant-from-scope']);
    expect(calls).toEqual([
      ['create', { id: 'tenant-from-scope', fields: [], revision: 0 }],
      ['update', 'tenant-from-scope', { fields: ['alpha', 'zeta'], revision: 1 }],
    ]);
    expect(out).toEqual({
      events: ['created-draft', 'updated-draft'],
      result: { fields: ['alpha', 'zeta'] },
    });
  });

  test('a row changes once, to its revision + 1', () => {
    const row = { id: 'tenant-from-scope', revision: 4 };
    const { calls, ctx } = fake(tenant, row);
    const out = decide({ values: { b: 1, a: 2 } }, ctx);
    expect(calls).toEqual([['update', row, { fields: ['a', 'b'], revision: 5 }]]);
    expect(out).toEqual({ events: ['updated-draft'], result: { fields: ['a', 'b'] } });
  });

  test('the same members again still change the row', () => {
    const { calls, ctx } = fake(tenant, { id: 'tenant-from-scope', revision: 1 });
    decide({ values: { a: 1 } }, ctx);
    expect(calls).toEqual([['update', expect.anything(), { fields: ['a'], revision: 2 }]]);
  });

  test('a scope that is not a tenant is internal and loads nothing', () => {
    const { loaded, calls, ctx } = fake({ level: 'backend', backendId: 'b' }, undefined);
    expect(() => decide({ values: { a: 1 } }, ctx)).toThrowError(
      expect.objectContaining({ kind: 'internal' }),
    );
    expect(loaded).toEqual([]);
    expect(calls).toEqual([]);
  });
});

describe('config.set runs at once (G10)', () => {
  test.each(['async', 'either'] as const)(
    'an execution override %s on <m>.config.set is refused at compose and not applied',
    (execution) => {
      const built = buildRegistry(appOf([knobs], { execution: { 'knobs.config.set': execution } }));
      expect(built.problems).toContainEqual(
        expect.objectContaining({
          code: 'unknownExecutionOverrides',
          ref: 'knobs.config.set',
          severity: 'error',
        }),
      );
      expect(built.actions.get('knobs.config.set')?.execution).toBe('sync');
    },
  );
});
