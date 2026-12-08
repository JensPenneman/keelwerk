import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post } from '../../test/authorization/post-fixture.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Registry } from '../registry/registry.ts';
import { checkWrittenItems } from './check-written-items.ts';

const entry = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const create = entityAction('create', { generated: 'create' }) as unknown as ActionEntry;
const allow = rule({ id: 'doc.post.create', effect: 'allow', actions: ['create'] });
const refusing = (id: string, transport: string) =>
  rule({
    id,
    effect: 'deny',
    principal: 'user',
    subject: { transports: [transport] },
    actions: ['*'],
    check: () => ({ status: 'draft' }),
    reason: `Not over ${transport}.`,
  });

function written(rules: readonly NormalizedRule[], transport: string | null) {
  return checkWrittenItems({
    unit: {} as never,
    registry: { modules: [] } as unknown as Registry,
    rules,
    action: create,
    principal: context().principal,
    scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
    transport,
    written: [
      {
        entry,
        id: 'p1',
        created: true,
        loaded: undefined,
        loadedVersion: 0,
        row: { id: 'p1', status: 'draft' },
        events: [],
        opened: [],
        images: [],
      },
    ],
  });
}

describe('checkWrittenItems', () => {
  test('a write over Y is not refused by a deny bound to X', async () => {
    await expect(written([allow, refusing('app.noX', 'x')], 'y')).resolves.toBeUndefined();
  });

  test('a deny bound to Y still refuses the write over Y', async () => {
    await expect(written([allow, refusing('app.noY', 'y')], 'y')).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });

  test('without a transport the deny bound to X refuses', async () => {
    await expect(written([allow, refusing('app.noX', 'x')], null)).rejects.toMatchObject({
      kind: 'forbidden',
    });
  });
});
