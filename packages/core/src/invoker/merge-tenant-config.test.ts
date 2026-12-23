import { describe, expect, test } from 'vitest';
import { mergeTenantConfig } from './merge-tenant-config.ts';

const backend = { knobs: { greeting: 'hello', size: 3 }, other: { a: 1 } };

describe('mergeTenantConfig', () => {
  test("the tenant's member wins over the backend's", () => {
    expect(mergeTenantConfig(backend, { knobs: { greeting: 'hi' } })?.knobs).toMatchObject({
      greeting: 'hi',
    });
  });

  test('members the tenant did not set stay the backend’s, and other modules are untouched', () => {
    const merged = mergeTenantConfig(backend, { knobs: { greeting: 'hi' } });
    expect(merged).toEqual({ knobs: { greeting: 'hi', size: 3 }, other: { a: 1 } });
    expect(backend.knobs.greeting).toBe('hello');
  });

  test('a module only the tenant configured is taken as it is', () => {
    expect(mergeTenantConfig(backend, { fresh: { x: 'y' } })).toEqual({
      ...backend,
      fresh: { x: 'y' },
    });
    expect(mergeTenantConfig(undefined, { fresh: { x: 'y' } })).toEqual({ fresh: { x: 'y' } });
  });

  test('a backend value that is not an object gives way to the tenant’s members', () => {
    expect(mergeTenantConfig({ knobs: 'text' }, { knobs: { a: 1 } })).toEqual({ knobs: { a: 1 } });
  });

  test('core is never merged', () => {
    const base = { core: { plan: 'free' } };
    expect(mergeTenantConfig(base, { core: { plan: 'gold' } })).toBe(base);
    expect(mergeTenantConfig(base, { core: { plan: 'gold' }, knobs: { a: 1 } })).toEqual({
      core: { plan: 'free' },
      knobs: { a: 1 },
    });
  });

  test('no override answers the backend’s object', () => {
    expect(mergeTenantConfig(backend, undefined)).toBe(backend);
    expect(mergeTenantConfig(backend, {})).toBe(backend);
    expect(mergeTenantConfig(undefined, undefined)).toBeUndefined();
  });

  test('a module named __proto__ stays a plain member', () => {
    const merged = mergeTenantConfig(backend, JSON.parse('{"__proto__":{"x":1}}'));
    expect(Object.getPrototypeOf(merged)).toBe(Object.prototype);
    expect(Object.keys(merged ?? {})).toContain('__proto__');
  });
});
