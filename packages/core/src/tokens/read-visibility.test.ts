import { describe, expect, test } from 'vitest';
import { ruleEntry } from '../../test/authorization/fixtures.ts';
import { actionOf, registryOf, user } from '../../test/invoker/invoker-kit.ts';
import { normalizeRule } from '../authorization/normalize-rule.ts';
import type { Scope } from '../storage/scope.ts';
import { readVisibility } from './read-visibility.ts';
import type { StateTokenContext } from './state-token-context.ts';

const registry = registryOf([actionOf('doc.post.search', { kind: 'query', entity: 'doc.post' })]);
const entry = (() => {
  const found = registry.entities.get('doc.post');
  if (found === undefined) throw new Error('the fixture has no doc.post');
  return found;
})();
const scope: Scope = { level: 'tenant', backendId: 'b1', tenantId: 't1' };
const readers = normalizeRule(
  ruleEntry({ id: 'doc.post.readers', effect: 'allow', actions: ['read'], where: () => ({}) }),
);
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

function idsOf(rules: StateTokenContext['rules'], transport?: string | null): string[] {
  const context: StateTokenContext = {
    registry,
    rules,
    principal: user('ada'),
    epoch: 0,
    sealKey: new Uint8Array(32),
    ...(transport === undefined ? {} : { transport }),
  };
  return readVisibility(context, entry, scope).rules.map((rule) => rule.id);
}

describe('readVisibility', () => {
  test('the visibility of a call over Y leaves out a deny bound to X', () => {
    expect(idsOf([readers, denyX], 'y')).toEqual(['doc.post.readers']);
    expect(idsOf([readers, denyX], 'x')).toContain('app.noUserOverX');
    expect(idsOf([readers, denyX])).toContain('app.noUserOverX');
  });

  test('an app without transport-bound rules has one visibility on every transport', () => {
    expect(
      readVisibility(
        {
          registry,
          rules: [readers],
          principal: user('ada'),
          epoch: 0,
          sealKey: new Uint8Array(32),
          transport: 'y',
        },
        entry,
        scope,
      ),
    ).toEqual(
      readVisibility(
        {
          registry,
          rules: [readers],
          principal: user('ada'),
          epoch: 0,
          sealKey: new Uint8Array(32),
        },
        entry,
        scope,
      ),
    );
  });
});
