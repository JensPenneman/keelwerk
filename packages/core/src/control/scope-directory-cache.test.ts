import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { NamespaceRef } from '../storage/namespace-ref.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import type { ControlStore } from './control-store.ts';
import { createScopeDirectoryCache } from './scope-directory-cache.ts';

const seam = vi.hoisted(() => ({
  rows: {} as Record<string, StorageRow[]>,
  asked: [] as { ref: string; where: unknown; includeArchived: boolean | undefined }[],
}));
vi.mock('./find-control-rows.ts', () => ({
  findControlRows: (
    _store: unknown,
    ref: string,
    where: Record<string, unknown>,
    includeArchived?: boolean,
  ) => {
    seam.asked.push({ ref, where, includeArchived });
    const rows = seam.rows[ref] ?? [];
    return Promise.resolve(
      rows.filter((row) => Object.entries(where).every(([key, value]) => row[key] === value)),
    );
  },
}));

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [backendId, tenantA, tenantB] = [uuid(1), uuid(2), uuid(3)];
const namespace = { id: 'n' } as unknown as NamespaceRef;
const row = (fields: Record<string, unknown>) => fields as unknown as StorageRow;
const configRow = (tenantId: string, module: string, values: unknown) =>
  row({ tenantId, module, values });

const cache = () =>
  createScopeDirectoryCache({
    store: {} as ControlStore,
    book: { namespaceOf: async () => namespace } as never,
    log: {} as never,
  });
const configReads = () => seam.asked.filter((ask) => ask.ref === 'core.tenantConfig');

beforeEach(() => {
  seam.asked = [];
  seam.rows = {
    'core.backend': [row({ id: backendId, placement: 'p', app: 'app' })],
    'core.tenant': [row({ id: tenantA, backendId }), row({ id: tenantB, backendId })],
    'core.tenantConfig': [
      configRow(tenantA, 'knobs', { greeting: 'hi' }),
      configRow(tenantA, 'other', { a: 1 }),
      configRow(tenantA, 'broken', null),
      configRow(tenantB, 'knobs', { greeting: 'yo' }),
    ],
  };
});

describe('the scope directory cache, tenant overrides', () => {
  test("a tenant's record carries its overrides by module", async () => {
    const a = await cache().lookup.tenant(tenantA);
    const b = await cache().lookup.tenant(tenantB);
    expect(a?.config).toEqual({ knobs: { greeting: 'hi' }, other: { a: 1 } });
    expect(b?.config).toEqual({ knobs: { greeting: 'yo' } });
  });

  test('a tenant without rows has no config, and never another tenant’s', async () => {
    seam.rows['core.tenantConfig'] = [configRow(tenantB, 'knobs', { greeting: 'yo' })];
    const record = await cache().lookup.tenant(tenantA);
    expect(record).toBeDefined();
    expect(record).not.toHaveProperty('config');
  });

  test('a tenant whose rows hold no plain object has no config', async () => {
    seam.rows['core.tenantConfig'] = [
      configRow(tenantA, 'knobs', [1]),
      configRow(tenantA, 'x', null),
    ];
    expect(await cache().lookup.tenant(tenantA)).not.toHaveProperty('config');
  });

  test('the overrides are read once per cache miss, and again after invalidate', async () => {
    const directory = cache();
    await directory.lookup.tenant(tenantA);
    await directory.lookup.tenant(tenantA);
    expect(configReads()).toHaveLength(1);
    seam.rows['core.tenantConfig'] = [configRow(tenantA, 'knobs', { greeting: 'new' })];
    directory.invalidate();
    expect((await directory.lookup.tenant(tenantA))?.config).toEqual({
      knobs: { greeting: 'new' },
    });
    expect(configReads()).toHaveLength(2);
  });

  test('the archived lookup reads the same rows, archived ones included', async () => {
    const directory = cache();
    expect((await directory.archivedLookup.tenant(tenantA))?.config).toEqual({
      knobs: { greeting: 'hi' },
      other: { a: 1 },
    });
    expect(configReads()).toEqual([
      { ref: 'core.tenantConfig', where: { tenantId: tenantA }, includeArchived: true },
    ]);
    await directory.lookup.tenant(tenantA);
    expect(configReads()[1]?.includeArchived).toBe(false);
  });

  test('a backend record never carries a tenant’s override and reads no tenant rows', async () => {
    const record = await cache().lookup.backend(backendId);
    expect(record).not.toHaveProperty('config');
    expect(configReads()).toHaveLength(0);
  });
});
