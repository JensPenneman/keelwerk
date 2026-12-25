import { describe, expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post, subjectOf } from '../../test/authorization/post-fixture.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import { callerView } from './caller-view.ts';

const entry = { ref: 'doc.post', descriptor: post } as unknown as EntityEntry;
const action = entityAction('query', { generated: 'query' });
const own = rule({
  id: 'doc.post.own',
  effect: 'allow',
  actions: ['read'],
  where: (ctx) => ({ ownerId: subjectOf(ctx) }),
});
const denyX = rule({
  id: 'app.noUserOverX',
  effect: 'deny',
  principal: 'user',
  subject: { transports: ['x'] },
  actions: ['*'],
  reason: 'Not over x.',
});

function planOf(rules: readonly NormalizedRule[], transport: string | null) {
  return callerView({
    entry,
    rules,
    action,
    context: context(),
    transport,
    input: undefined,
  }).plan;
}

describe('callerView', () => {
  test("an owner's read plan over Y keeps its rows when a deny is bound to X", () => {
    const kept = planOf([own, denyX], 'y');
    expect(kept.kind).toBe('conditional');
    expect(kept.where).toEqual(planOf([own], 'y').where);
    expect(planOf([own, denyX], 'x').kind).toBe('never');
  });

  test('without a transport a deny that lists transports applies', () => {
    expect(planOf([own, denyX], null).kind).toBe('never');
  });
});
