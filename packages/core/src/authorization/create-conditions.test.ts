import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post, subjectOf } from '../../test/authorization/post-fixture.ts';
import type { PrincipalContext } from '../contexts/principal-context.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import type { Registry } from '../registry/registry.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import { checkWrittenItems } from '../write-path/check-written-items.ts';
import { evaluateGate } from './evaluate-gate.ts';
import type { NormalizedRule } from './normalized-rule.ts';

const entry = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const create = entityAction('create', { generated: 'create' });
const update = entityAction('update', { generated: 'update' });
const user = context();
const admin = { ...user, principal: { ...user.principal, roles: ['admin'] } } as PrincipalContext;
const isAdmin = (ctx: PrincipalContext) => ctx.principal.roles.includes('admin');
const own = (ctx: PrincipalContext) => ({ ownerId: subjectOf(ctx) });

const gate = (rules: readonly NormalizedRule[], who: PrincipalContext = user) =>
  evaluateGate({ rules, action: create, context: who }).allowed;

async function judge(
  action: ReturnType<typeof entityAction>,
  rules: readonly NormalizedRule[],
  row: StorageRow,
  who: PrincipalContext = user,
  loaded?: StorageRow,
): Promise<'allowed' | 'forbidden'> {
  try {
    await checkWrittenItems({
      unit: {} as never,
      registry: { modules: [] } as unknown as Registry,
      rules,
      action: action as unknown as ActionEntry,
      principal: who.principal,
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

const everyone = rule({
  id: 'doc.post.everyone',
  effect: 'allow',
  actions: ['create', 'update'],
  principal: 'user',
});

describe("a create's new row passes an allow's where and check (section 8.2)", () => {
  test('a caller test in where and a check: only those callers create, and only such rows', async () => {
    const editors = rule({
      id: 'doc.post.editors',
      effect: 'allow',
      actions: ['create'],
      principal: 'user',
      where: isAdmin,
      check: () => ({ status: 'draft' }),
    });
    expect(gate([editors])).toBe(false);
    expect(await judge(create, [editors], { id: 'n', status: 'draft' })).toBe('forbidden');
    expect(gate([editors], admin)).toBe(true);
    expect(await judge(create, [editors], { id: 'n', status: 'draft' }, admin)).toBe('allowed');
    const published = { id: 'n', status: 'published' };
    expect(await judge(create, [editors], published, admin)).toBe('forbidden');
  });

  test('a row condition in where and a check: the new row passes both', async () => {
    const authors = rule({
      id: 'doc.post.authors',
      effect: 'allow',
      actions: ['create'],
      principal: 'user',
      where: own,
      check: () => ({ status: { in: ['draft', 'published'] } }),
    });
    const ours = { id: 'n', status: 'draft', ownerId: 'u1' };
    expect(await judge(create, [authors], ours)).toBe('allowed');
    expect(await judge(create, [authors], { ...ours, ownerId: 'u2' })).toBe('forbidden');
    expect(await judge(create, [authors], { ...ours, status: 'gone' })).toBe('forbidden');
  });

  test('a deny whose where holds for no row of this caller does not apply to a create', async () => {
    const publishers = rule({
      id: 'doc.post.publishers',
      effect: 'deny',
      actions: ['create', 'update'],
      where: (ctx) => !isAdmin(ctx),
      check: () => ({ status: 'published' }),
      reason: 'Only an admin publishes.',
    });
    const creators = rule({
      id: 'doc.post.creators',
      effect: 'deny',
      actions: ['create'],
      where: (ctx) => !isAdmin(ctx),
      check: () => true,
      reason: 'Only an admin creates.',
    });
    const published = { id: 'n', status: 'published' };
    expect(await judge(create, [everyone, publishers], published)).toBe('forbidden');
    expect(await judge(create, [everyone, publishers], published, admin)).toBe('allowed');
    const stored = { id: 'p', status: 'draft' };
    const later = { ...stored, status: 'published' };
    expect(await judge(update, [everyone, publishers], later, admin, stored)).toBe('allowed');
    expect(gate([everyone, creators])).toBe(false);
    expect(gate([everyone, creators], admin)).toBe(true);
  });

  test('a deny with a row condition in where and a check refuses a new row its check matches', async () => {
    const review = rule({
      id: 'doc.post.review',
      effect: 'deny',
      actions: ['create', 'update'],
      where: () => ({ status: 'draft' }),
      check: () => ({ status: 'published' }),
      reason: 'A draft is reviewed before it is published.',
    });
    const published = { id: 'n', status: 'published' };
    expect(await judge(create, [everyone, review], published)).toBe('forbidden');
    expect(await judge(create, [everyone, review], { id: 'n', status: 'draft' })).toBe('allowed');
  });

  test('a rule whose where and check cannot both hold admits no create although the gate opens', async () => {
    const publish = rule({
      id: 'doc.post.publish',
      effect: 'allow',
      actions: ['create'],
      principal: 'user',
      where: () => ({ status: 'draft' }),
      check: () => ({ status: 'published' }),
    });
    expect(gate([publish])).toBe(true);
    expect(await judge(create, [publish], { id: 'n', status: 'draft' })).toBe('forbidden');
    expect(await judge(create, [publish], { id: 'n', status: 'published' })).toBe('forbidden');
  });

  test('a change keeps a row inside the scope of its where only when the check repeats it', async () => {
    const stored = { id: 'p', ownerId: 'u1' };
    const given = { ...stored, ownerId: 'u2' };
    const where = rule({
      id: 'doc.post.mine',
      effect: 'allow',
      actions: ['update'],
      principal: 'user',
      where: own,
    });
    const both = rule({
      id: 'doc.post.mine',
      effect: 'allow',
      actions: ['update'],
      principal: 'user',
      where: own,
      check: own,
    });
    expect(await judge(update, [where], given, user, stored)).toBe('allowed');
    expect(await judge(update, [both], given, user, stored)).toBe('forbidden');
  });

  test('an allow whose check holds for no row of this caller still opens its reads', () => {
    const shut = rule({
      id: 'doc.post.shut',
      effect: 'allow',
      actions: ['get', 'update'],
      principal: 'user',
      check: () => false,
    });
    const get = entityAction('get', { generated: 'get' });
    expect(evaluateGate({ rules: [shut], action: get, context: user }).allowed).toBe(true);
    expect(evaluateGate({ rules: [shut], action: update, context: user }).allowed).toBe(false);
  });
});
