import { expect, test } from 'vitest';
import { normalizeCondition } from '../conditions/normalize-condition.ts';
import { backendScopeIds } from './backend-scope-ids.ts';
import type { ControlStore } from './control-store.ts';

/** A control store that answers each find by entity ref and records what each find asked. */
function storeOf(rows: Readonly<Record<string, readonly Record<string, unknown>[]>>) {
  const asked: { ref: string; where: unknown; includeArchived: unknown }[] = [];
  const find = async (
    entity: { readonly ref: string },
    query: { readonly where: unknown; readonly includeArchived?: unknown },
  ) => {
    asked.push({ ref: entity.ref, where: query.where, includeArchived: query.includeArchived });
    return { rows: rows[entity.ref] ?? [] };
  };
  const store = {
    entity: (ref: string) => ({ ref }),
    read: (fn: (unit: unknown) => Promise<unknown>) => fn({ rows: { find } }),
  } as unknown as ControlStore;
  return { store, asked };
}

test('the backend id comes first, then every tenant of the backend, archived rows included', async () => {
  const { store, asked } = storeOf({
    'core.backend': [{ id: 'b1' }],
    'core.tenant': [{ id: 't1' }, { id: 't2' }],
  });
  expect(await backendScopeIds(store, 'b1')).toEqual(['b1', 't1', 't2']);
  expect(asked).toEqual([
    { ref: 'core.backend', where: normalizeCondition({ id: 'b1' }), includeArchived: true },
    { ref: 'core.tenant', where: normalizeCondition({ backendId: 'b1' }), includeArchived: true },
  ]);
});

test('an unknown backend is not_found, and its tenants are not read', async () => {
  const { store, asked } = storeOf({ 'core.tenant': [{ id: 't1' }] });
  await expect(backendScopeIds(store, 'nope')).rejects.toMatchObject({ kind: 'not_found' });
  expect(asked.map((entry) => entry.ref)).toEqual(['core.backend']);
});
