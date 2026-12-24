import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post } from '../../test/authorization/post-fixture.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Registry } from '../registry/registry.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import { checkWrittenItems } from './check-written-items.ts';

const plain = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const drafted = {
  ...plain,
  behaviour: { defaults: { status: 'draft' } },
} as unknown as EntityEntry;
const create = entityAction('create', { generated: 'create' });
const update = entityAction('update', { generated: 'update' });

async function judge(
  action: ReturnType<typeof entityAction>,
  rules: readonly NormalizedRule[],
  row: StorageRow,
  over: { readonly loaded?: StorageRow; readonly entry?: EntityEntry } = {},
): Promise<'allowed' | 'forbidden'> {
  const { loaded, entry = plain } = over;
  try {
    await checkWrittenItems({
      unit: {} as never,
      registry: { modules: [] } as unknown as Registry,
      rules,
      action: action as unknown as ActionEntry,
      principal: context().principal,
      scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
      transport: null,
      written: [
        {
          entry,
          id: String(row.id),
          created: loaded === undefined,
          loaded,
          loadedVersion: loaded === undefined ? 0 : 1,
          row,
          events: [],
          opened: [],
          images: [],
        },
      ],
    });
    return 'allowed';
  } catch (error) {
    if ((error as { kind?: string }).kind === 'forbidden') return 'forbidden';
    throw error;
  }
}

const titles = (actions: readonly string[]) =>
  rule({ id: 'doc.post.titles', effect: 'allow', actions, principal: 'user', fields: ['title'] });

describe('the fields a create sets lie within the field lists (section 8.1)', () => {
  test('an allow with a field list admits a create that sets only the listed fields', async () => {
    expect(await judge(create, [titles(['create'])], { id: 'n', title: 't' })).toBe('allowed');
    const published = { id: 'n', title: 't', status: 'published' };
    expect(await judge(create, [titles(['create'])], published)).toBe('forbidden');
  });

  test('a field deny refuses a create that sets the field', async () => {
    const rules = [
      rule({ id: 'doc.post.writers', effect: 'allow', actions: ['write'], principal: 'user' }),
      rule({
        id: 'doc.post.status',
        effect: 'deny',
        actions: ['write'],
        fields: ['status'],
        reason: 'Only the review sets the status.',
      }),
    ];
    expect(await judge(create, rules, { id: 'n', status: 'approved' })).toBe('forbidden');
    expect(await judge(create, rules, { id: 'n', title: 't' })).toBe('allowed');
  });

  test('a field at its declared default is not a field the create sets', async () => {
    const draft = { id: 'n', title: 't', status: 'draft' };
    const published = { id: 'n', title: 't', status: 'published' };
    expect(await judge(create, [titles(['create'])], draft, { entry: drafted })).toBe('allowed');
    expect(await judge(create, [titles(['create'])], published, { entry: drafted })).toBe(
      'forbidden',
    );
  });

  test('a change sets the fields that differ from the stored row', async () => {
    const stored = { id: 'p1', title: 'a', status: 'draft' };
    const retitled = { ...stored, title: 'b' };
    const published = { ...stored, status: 'published' };
    expect(await judge(update, [titles(['update'])], retitled, { loaded: stored })).toBe('allowed');
    expect(await judge(update, [titles(['update'])], published, { loaded: stored })).toBe(
      'forbidden',
    );
  });
});
