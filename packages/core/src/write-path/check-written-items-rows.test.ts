import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post, subjectOf } from '../../test/authorization/post-fixture.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Registry } from '../registry/registry.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import { checkWrittenItems } from './check-written-items.ts';

const posts = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const notes = { ref: 'doc.note', descriptor: post } as unknown as EntityEntry;
const own = (ctx: Parameters<typeof subjectOf>[0]) => ({ ownerId: subjectOf(ctx) });
// A command without a target (`creates: true`) and an instance command of doc.post.
const stamp = entityAction('stamp', { kind: 'command', instance: false });
const fork = entityAction('fork', { kind: 'command', instance: true });

interface Written {
  readonly row: StorageRow;
  readonly loaded?: StorageRow;
  readonly entry?: EntityEntry;
}

async function judge(
  action: ReturnType<typeof entityAction>,
  rules: readonly NormalizedRule[],
  rows: readonly Written[],
): Promise<'allowed' | 'forbidden'> {
  try {
    await checkWrittenItems({
      unit: {} as never,
      registry: { modules: [] } as unknown as Registry,
      rules,
      action: action as unknown as ActionEntry,
      principal: context().principal,
      scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
      transport: null,
      written: rows.map(({ row, loaded, entry = posts }) => ({
        entry,
        id: String(row.id),
        created: loaded === undefined,
        loaded,
        loadedVersion: loaded === undefined ? 0 : 1,
        row,
        events: [],
        opened: [],
        images: [],
      })),
    });
    return 'allowed';
  } catch (error) {
    if ((error as { kind?: string }).kind === 'forbidden') return 'forbidden';
    throw error;
  }
}

const mine = (actions: readonly string[]) =>
  rule({ id: 'doc.post.mine', effect: 'allow', actions, principal: 'user', where: own });

describe('each row a command writes of its own entity is judged by what happened to it (section 8.4)', () => {
  test('a stored row that a command without a target changes meets the deny over it', async () => {
    const rules = [
      rule({ id: 'doc.post.stampers', effect: 'allow', actions: ['stamp'], principal: 'user' }),
      rule({
        id: 'doc.post.locked',
        effect: 'deny',
        actions: ['stamp'],
        where: () => ({ status: 'locked' }),
        reason: 'A locked post stays as it is.',
      }),
    ];
    const stored = { id: 'p1', status: 'locked', title: 'a', ownerId: 'u1' };
    expect(await judge(stamp, rules, [{ row: { ...stored, title: 'b' }, loaded: stored }])).toBe(
      'forbidden',
    );
  });

  test("a stored row that a command without a target changes passes the allow's where", async () => {
    const theirs = { id: 'p1', title: 'a', ownerId: 'u2' };
    const ours = { id: 'p2', title: 'a', ownerId: 'u1' };
    const changed = (row: StorageRow) => [{ row: { ...row, title: 'b' }, loaded: row }];
    expect(await judge(stamp, [mine(['stamp'])], changed(theirs))).toBe('forbidden');
    expect(await judge(stamp, [mine(['stamp'])], changed(ours))).toBe('allowed');
  });

  test("a row that an instance command creates passes the allow's where", async () => {
    expect(await judge(fork, [mine(['fork'])], [{ row: { id: 'n', ownerId: 'u2' } }])).toBe(
      'forbidden',
    );
    expect(await judge(fork, [mine(['fork'])], [{ row: { id: 'n', ownerId: 'u1' } }])).toBe(
      'allowed',
    );
  });

  test('the new row of an instance command needs an allow that admits it, not the one that selected the target', async () => {
    const published = rule({
      id: 'doc.post.forkers',
      effect: 'allow',
      actions: ['fork'],
      principal: 'user',
      where: () => ({ status: 'published' }),
    });
    const drafts = rule({
      id: 'doc.post.ownDrafts',
      effect: 'allow',
      actions: ['fork'],
      principal: 'user',
      where: (ctx) => ({ status: 'draft', ownerId: subjectOf(ctx) }),
    });
    const copy = { row: { id: 'n', status: 'draft', ownerId: 'u1' } };
    expect(await judge(fork, [published], [copy])).toBe('forbidden');
    expect(await judge(fork, [published, drafts], [copy])).toBe('allowed');
  });

  test('one refused row of several refuses the call', async () => {
    const ours = { id: 'p1', title: 'ab', ownerId: 'u1' };
    const theirs = { id: 'p2', title: 'ab', ownerId: 'u2' };
    const rows: Written[] = [
      { row: { id: 'n', title: 'b', ownerId: 'u1' } },
      { row: { ...ours, title: 'a' }, loaded: ours },
    ];
    expect(await judge(stamp, [mine(['stamp'])], rows)).toBe('allowed');
    const more = [...rows, { row: { ...theirs, title: 'a' }, loaded: theirs }];
    expect(await judge(stamp, [mine(['stamp'])], more)).toBe('forbidden');
  });

  test('a row of another entity is written under the module authority and is not judged', async () => {
    const note = { id: 'x1', title: 'a', ownerId: 'u2' };
    const rows: Written[] = [
      { row: { id: 'n', ownerId: 'u1' } },
      { entry: notes, row: { ...note, title: 'b' }, loaded: note },
    ];
    expect(await judge(stamp, [mine(['stamp'])], rows)).toBe('allowed');
  });
});

describe('a when that throws where the rows of a set are judged', () => {
  test("ends the check with core.internal at the item's own input", async () => {
    const set = entityAction('set', { generated: 'set' });
    const writers = rule({
      id: 'doc.post.writers',
      effect: 'allow',
      actions: ['write'],
      principal: 'user',
    });
    const boom = rule({
      id: 'doc.post.boom',
      effect: 'deny',
      actions: ['update'],
      when: (_context, input) => {
        if ((input as { patch?: { title?: unknown } } | undefined)?.patch?.title === 'Boom') {
          throw new Error('a detail of the rule');
        }
        return false;
      },
      reason: 'Boom.',
    });
    const stored = { id: 'p1', title: 'a', ownerId: 'u1' };
    const run = checkWrittenItems({
      unit: {} as never,
      registry: { modules: [] } as unknown as Registry,
      rules: [writers, boom],
      action: set as unknown as ActionEntry,
      principal: context().principal,
      scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
      transport: null,
      input: { update: [{ id: 'p1', patch: { title: 'Boom' } }] },
      itemInputs: new Map([['p1', { id: 'p1', patch: { title: 'Boom' } }]]),
      written: [
        {
          entry: posts,
          id: 'p1',
          created: false,
          loaded: stored,
          loadedVersion: 1,
          row: { ...stored, title: 'Boom' },
          events: [],
          opened: [],
          images: [],
        },
      ],
    });
    await expect(run).rejects.toMatchObject({
      code: 'core.internal',
      message: 'Rule "doc.post.boom" failed while it evaluated its when.',
    });
  });
});
