import { describe, expect, test } from 'vitest';
import { context, rule } from '../../test/authorization/fixtures.ts';
import { subjectOf } from '../../test/authorization/post-fixture.ts';
import { exportCaslRules } from './export-casl-rules.ts';
import type { NormalizedRule } from './normalized-rule.ts';

const user = context();
const exported = (one: NormalizedRule) =>
  exportCaslRules({ rules: [one], principal: user.principal, scope: user.scope });
const own = (ctx: Parameters<typeof subjectOf>[0]) => ({ ownerId: subjectOf(ctx) });
const draft = () => ({ status: 'draft' });

describe("the client export carries a rule's where, never its check (section 8.7)", () => {
  test("a deny with a check is the server's, whatever its actions", () => {
    const review = rule({
      id: 'doc.post.review',
      effect: 'deny',
      actions: ['update'],
      check: () => ({ status: 'published' }),
      reason: 'A draft is reviewed first.',
    });
    expect(exported(review)).toEqual([
      expect.objectContaining({ serverOnly: true, inverted: true }),
    ]);
  });

  test("an allow with a check over an action that can create a row is the server's", () => {
    for (const actions of [['create'], ['write'], ['stamp'], ['*']]) {
      const authors = rule({
        id: 'doc.post.authors',
        effect: 'allow',
        actions,
        principal: 'user',
        where: own,
        check: draft,
      });
      expect(exported(authors)).toEqual([expect.objectContaining({ serverOnly: true })]);
    }
  });

  test('an allow with a check over changes only carries its where', () => {
    const editors = rule({
      id: 'doc.post.editors',
      effect: 'allow',
      actions: ['update'],
      principal: 'user',
      where: own,
      check: draft,
    });
    expect(exported(editors)[0]).toHaveProperty('conditions');
    expect(exported(editors)[0]).not.toHaveProperty('serverOnly');
    const drafts = rule({
      id: 'doc.post.drafts',
      effect: 'allow',
      actions: ['update'],
      principal: 'user',
      check: draft,
    });
    expect(exported(drafts)[0]).not.toHaveProperty('conditions');
    expect(exported(drafts)[0]).not.toHaveProperty('serverOnly');
  });

  test('a deny without a check carries its where', () => {
    const locked = rule({
      id: 'doc.post.locked',
      effect: 'deny',
      actions: ['write'],
      where: () => ({ status: 'locked' }),
      reason: 'Locked.',
    });
    expect(exported(locked)[0]).toHaveProperty('conditions');
    expect(exported(locked)[0]).not.toHaveProperty('serverOnly');
  });
});
