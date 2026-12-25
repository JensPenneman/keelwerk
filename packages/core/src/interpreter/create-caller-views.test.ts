import { describe, expect, test } from 'vitest';
import { ruleEntry } from '../../test/authorization/fixtures.ts';
import { actionOf, registryOf, user } from '../../test/invoker/invoker-kit.ts';
import { normalizeRule } from '../authorization/normalize-rule.ts';
import type { AnswerContext } from '../kernel/answer-context.ts';
import { createCallerViews } from './create-caller-views.ts';

const query = actionOf('doc.post.search', { kind: 'query', entity: 'doc.post' });
const command = actionOf('doc.post.close', { kind: 'command', entity: 'doc.post', instance: true });
const registry = registryOf([query, command]);
const readers = normalizeRule(
  ruleEntry({ id: 'doc.post.readers', effect: 'allow', actions: ['read'], where: () => ({}) }),
);
const closers = normalizeRule(
  ruleEntry({ id: 'doc.post.closers', effect: 'allow', actions: ['close'], where: () => ({}) }),
);
const entry = (() => {
  const found = registry.entities.get('doc.post');
  if (found === undefined) throw new Error('the fixture has no doc.post');
  return found;
})();
const context = {
  registry,
  principal: user('ada'),
  scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
} as unknown as AnswerContext;

describe('createCallerViews', () => {
  test('a command on its own entity plans forCaller as the read plan, never its own rules', () => {
    const view = createCallerViews([closers], command, null)(entry, context);
    expect(view.plan.kind).toBe('never');
    expect(view.plan.action).toBe('doc.post.query');
    expect(createCallerViews([readers, closers], command, null)(entry, context).plan.kind).toBe(
      'always',
    );
  });

  test("a custom action's view over Y keeps the owner's plan when a deny is bound to X", () => {
    const denyX = normalizeRule(
      ruleEntry({
        id: 'app.noUserOverX',
        module: 'app',
        effect: 'deny',
        principal: 'user',
        subject: { transports: ['x'] },
        actions: ['*'],
        reason: 'Not over that transport.',
      }),
    );
    expect(createCallerViews([readers, denyX], query, 'y')(entry, context).plan.kind).toBe(
      'always',
    );
    expect(createCallerViews([readers, denyX], query, 'x')(entry, context).plan.kind).toBe('never');
    expect(createCallerViews([readers, denyX], query, null)(entry, context).plan.kind).toBe(
      'never',
    );
  });

  test("a rule's when receives the input in the plan of the invoked query, and none in another", () => {
    const seen: unknown[] = [];
    const noting = normalizeRule(
      ruleEntry({
        id: 'doc.post.noting',
        effect: 'allow',
        actions: ['read'],
        when: (_ctx, input) => seen.push(input) > 0,
      }),
    );
    const input = { limit: 7 };
    createCallerViews([noting], query, null, input)(entry, context);
    createCallerViews([noting], command, null, input)(entry, context);
    createCallerViews([noting], undefined, null, input)(entry, context);
    expect(seen).toEqual([input, undefined, undefined]);
  });

  test('a query on its own entity is planned as invoked', () => {
    expect(createCallerViews([readers], query, null)(entry, context).plan.action).toBe(
      'doc.post.search',
    );
  });
});
