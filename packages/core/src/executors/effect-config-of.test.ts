import { describe, expect, test } from 'vitest';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import type { Scope } from '../storage/scope.ts';
import type { RunJobContext } from '../worker/run-job.ts';
import { effectConfigOf } from './effect-config-of.ts';

const knobs = shape({
  greeting: field.string().default('hello'),
  size: field.integer().default(1),
});
const backendRecord = { id: 'b', app: 'app', config: { knobs: { greeting: 'backend', size: 5 } } };
const asked: string[] = [];
const context = (tenants: Record<string, unknown>) =>
  ({
    directory: {
      backend: async (id: string) => (id === 'b' ? backendRecord : undefined),
      tenant: async (id: string) => {
        asked.push(id);
        return tenants[id];
      },
    },
    apps: new Map([['app', { source: { modules: [{ id: 'knobs', base: { config: knobs } }] } }]]),
  }) as unknown as Pick<RunJobContext, 'directory' | 'apps'>;
const tenantScope: Scope = { level: 'tenant', backendId: 'b', tenantId: 't1' };
const tenants = {
  t1: { id: 't1', config: { knobs: { greeting: 'tenant' } } },
  t2: { id: 't2', config: { knobs: { greeting: 'other tenant', size: 9 } } },
  t3: { id: 't3' },
};

describe('effectConfigOf', () => {
  test("an effect of a tenant reads the tenant's override", async () => {
    const got = await effectConfigOf(context(tenants), tenantScope, 'knobs');
    expect(got.value).toEqual({ greeting: 'tenant', size: 5 });
  });

  test('an effect of a tenant without overrides, or whose row is gone, reads the backend’s values', async () => {
    const plain = { ...tenantScope, tenantId: 't3' };
    expect((await effectConfigOf(context(tenants), plain, 'knobs')).value).toEqual({
      greeting: 'backend',
      size: 5,
    });
    const gone = { ...tenantScope, tenantId: 'missing' };
    expect((await effectConfigOf(context(tenants), gone, 'knobs')).value).toEqual({
      greeting: 'backend',
      size: 5,
    });
  });

  test('an effect of the backend reads the backend’s values only', async () => {
    asked.length = 0;
    const got = await effectConfigOf(
      context(tenants),
      { level: 'backend', backendId: 'b' },
      'knobs',
    );
    expect(got.value).toEqual({ greeting: 'backend', size: 5 });
    expect(asked).toEqual([]);
  });
});
