import { describe, expect, test } from 'vitest';
import { context, moduleAction, rule } from '../../test/authorization/fixtures.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { Registry } from '../registry/registry.ts';
import { authorizeInvoke } from './authorize-invoke.ts';

const registry = {
  modules: [{ id: 'doc', flags: {} }],
  entities: new Map(),
} as unknown as Registry;
const action = moduleAction('doc', 'publish') as unknown as ActionEntry;
const allow = rule({
  id: 'doc.publish',
  effect: 'allow',
  module: 'doc',
  subject: { module: 'doc' },
  actions: ['publish'],
});
const denyOver = (transport: string) =>
  rule({
    id: `app.noUserOver.${transport}`,
    effect: 'deny',
    principal: 'user',
    subject: { transports: [transport] },
    actions: ['*'],
    reason: `Not over ${transport}.`,
  });

function invoke(rules: readonly NormalizedRule[], transport: string | null): void {
  authorizeInvoke({
    registry,
    rules,
    action,
    principal: context().principal,
    scope: { level: 'tenant', backendId: 'b1', tenantId: 't1' },
    input: {},
    transport,
    caller: 'doc',
  });
}

describe('authorizeInvoke', () => {
  test('a nested invoke over Y passes a deny bound to X, and meets one bound to Y', () => {
    expect(() => invoke([allow, denyOver('x')], 'y')).not.toThrow();
    expect(() => invoke([allow, denyOver('y')], 'y')).toThrowError(
      expect.objectContaining({ kind: 'forbidden' }),
    );
  });

  test('a nested invoke without a transport meets the deny bound to X', () => {
    expect(() => invoke([allow, denyOver('x')], null)).toThrowError(
      expect.objectContaining({ kind: 'forbidden' }),
    );
  });
});
