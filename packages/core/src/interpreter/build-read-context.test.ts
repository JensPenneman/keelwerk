import { describe, expect, test } from 'vitest';
import { ruleEntry } from '../../test/authorization/fixtures.ts';
import { actionOf, registryOf, user } from '../../test/invoker/invoker-kit.ts';
import { normalizeRule } from '../authorization/normalize-rule.ts';
import type { Logger } from '../observability/logger.ts';
import type { Span } from '../observability/span.ts';
import { buildReadContext } from './build-read-context.ts';

const search = actionOf('doc.post.search', { kind: 'query', entity: 'doc.post' });
const registry = registryOf([search]);
const readers = normalizeRule(
  ruleEntry({ id: 'doc.post.readers', effect: 'allow', actions: ['read'], where: () => ({}) }),
);
const denyOver = (transport: string) =>
  normalizeRule(
    ruleEntry({
      id: `app.noUserOver.${transport}`,
      module: 'app',
      effect: 'deny',
      principal: 'user',
      subject: { transports: [transport] },
      actions: ['*'],
      reason: 'Not over that transport.',
    }),
  );

function canSearch(transport: string | null, over: string): boolean {
  const contexts = buildReadContext({
    registry,
    authorities: new WeakMap(),
    rules: [readers, denyOver(over)],
    principal: user('ada'),
    scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
    clock: {
      now: () => {
        throw new Error('not used');
      },
    },
    request: { transport: 'job', requestId: 'r1' },
    config: () => undefined,
    log: {} as Logger,
    trace: {} as Span,
    transport,
  });
  const ability = contexts.forModule('doc').ability as {
    can(ref: string, input?: unknown): boolean;
  };
  return ability.can('doc.post.search', {});
}

describe('buildReadContext', () => {
  test('the ability of a call over Y answers as the gate does', () => {
    expect(canSearch('y', 'x')).toBe(true);
    expect(canSearch('y', 'y')).toBe(false);
  });

  test('the ability of a context without a transport meets a deny bound to X', () => {
    expect(canSearch(null, 'x')).toBe(false);
  });
});
