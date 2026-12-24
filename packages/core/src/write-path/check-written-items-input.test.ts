import { expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post } from '../../test/authorization/post-fixture.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Registry } from '../registry/registry.ts';
import { checkWrittenItems } from './check-written-items.ts';

const entry = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const update = entityAction('update', { generated: 'update' });
const fixing = rule({
  id: 'doc.post.fixing',
  effect: 'allow',
  actions: ['update'],
  principal: 'user',
  when: (_context, input) => (input as { why?: string } | undefined)?.why === 'fix',
});

function judge(input: unknown): Promise<void> {
  const stored = { id: 'p1', title: 'a', ownerId: 'u1' };
  return checkWrittenItems({
    unit: {} as never,
    registry: { modules: [] } as unknown as Registry,
    rules: [fixing],
    action: update as unknown as ActionEntry,
    principal: context().principal,
    scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
    transport: null,
    input,
    written: [
      {
        entry,
        id: 'p1',
        created: false,
        loaded: stored,
        loadedVersion: 1,
        row: { ...stored, title: 'b' },
        events: [],
        opened: [],
        images: [],
      },
    ],
  });
}

test('the rows a call writes are judged under the rules its input selects (section 8.4)', async () => {
  await expect(judge({ why: 'fix' })).resolves.toBeUndefined();
  await expect(judge({ why: 'other' })).rejects.toMatchObject({ kind: 'forbidden' });
});
