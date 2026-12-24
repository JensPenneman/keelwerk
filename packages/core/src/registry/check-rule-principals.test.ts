import { describe, expect, test } from 'vitest';
import { appOf, makeModule, shopBase, widget } from '../../test/registry-kit.ts';
import { defineRule } from '../dsl/define-rule.ts';
import { buildRegistry } from './build-registry.ts';

/** The problem codes of an app whose shop module holds one rule over widget reads. */
function codes(spec: object, options: object = {}): readonly string[] {
  const rule = defineRule(
    shopBase as never,
    'widget' as never,
    { actions: ['read'], ...spec } as never,
  );
  const shop = makeModule(
    { id: 'shop', entities: { widget } },
    { policies: { widget: { r: rule } } },
  );
  return buildRegistry(appOf([shop], options)).problems.map((problem) => problem.code);
}

/** A rule entry as an app writes it in `policies.add` or `policies.replace`. */
const raw = (extra: object) => ({
  id: 'app.x',
  module: 'app',
  effect: 'allow',
  subject: { module: 'shop', entity: 'widget' },
  actions: ['read'],
  disabled: false,
  ...extra,
});
const named = { effect: 'allow', principal: 'user' };

describe('who a rule admits is said when the app is defined (section 8.1)', () => {
  test('an allow names its principal kinds or says public: true', () => {
    expect(codes({ effect: 'allow' })).toEqual(['allowWithoutPrincipal']);
    expect(codes({ effect: 'allow', public: false })).toEqual(['allowWithoutPrincipal']);
    expect(codes({ effect: 'allow', public: true })).toEqual([]);
    expect(codes(named)).toEqual([]);
  });

  test('public: true stands only on an allow without a principal list', () => {
    expect(codes({ effect: 'allow', public: true, principal: 'user' })).toEqual([
      'publicRuleConflict',
    ]);
    expect(codes({ effect: 'deny', public: true, reason: 'r' })).toEqual(['publicRuleConflict']);
  });

  test('a principal list names one or more of the five kinds, on an allow and on a deny', () => {
    expect(codes({ effect: 'allow', principal: [] })).toEqual(['unknownPrincipalKind']);
    expect(codes({ effect: 'deny', principal: [], reason: 'r' })).toEqual(['unknownPrincipalKind']);
    expect(codes({ effect: 'deny', principal: 'users', reason: 'r' })).toEqual([
      'unknownPrincipalKind',
    ]);
    expect(codes({ effect: 'allow', principal: ['user', 'robot'] })).toEqual([
      'unknownPrincipalKind',
    ]);
    expect(codes({ effect: 'allow', principal: 'anonymous' })).toEqual([]);
    expect(codes({ effect: 'deny', reason: 'r' })).toEqual([]);
  });

  test('the rules of the app are judged alike, and a disabled rule is not judged', () => {
    expect(codes(named, { policies: { add: [raw({})] } })).toEqual(['allowWithoutPrincipal']);
    expect(codes(named, { policies: { add: [raw({ public: true })] } })).toEqual([]);
    expect(codes(named, { policies: { add: [raw({ public: false })] } })).toEqual([
      'allowWithoutPrincipal',
    ]);
    const replaced = { policies: { replace: { shop: [raw({ id: 'shop.y' })] } } };
    expect(codes(named, replaced)).toEqual(['allowWithoutPrincipal']);
    expect(codes({ effect: 'allow' }, { policies: { disable: ['shop.widget.r'] } })).toEqual([]);
  });
});
