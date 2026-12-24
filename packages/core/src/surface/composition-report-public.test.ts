import { expect, test } from 'vitest';
import { appOf, makeModule, shopBase, widget } from '../../test/registry-kit.ts';
import { defineRule } from '../dsl/define-rule.ts';
import { buildRegistry } from '../registry/build-registry.ts';
import type { Registry } from '../registry/registry.ts';
import { compositionReport } from './composition-report.ts';

function registryWith(spec: object): Registry {
  const rule = defineRule(
    shopBase as never,
    'widget' as never,
    { effect: 'allow', actions: ['read'], ...spec } as never,
  );
  return buildRegistry(
    appOf([
      makeModule({ id: 'shop', entities: { widget } }, { policies: { widget: { open: rule } } }),
    ]),
  );
}

const reportRow = (registry: Registry) =>
  compositionReport(registry).rules.find((rule) => rule.id === 'shop.widget.open');

test('a rule that says public: true carries it into its entry and the composition report', () => {
  const registry = registryWith({ public: true });
  expect(registry.rules.get('shop.widget.open')?.public).toBe(true);
  expect(reportRow(registry)?.public).toBe(true);
});

test('a rule with public: false or without it carries no public member', () => {
  for (const spec of [{ public: false, principal: 'user' }, { principal: 'user' }]) {
    const registry = registryWith(spec);
    expect(registry.rules.get('shop.widget.open')).not.toHaveProperty('public');
    expect(reportRow(registry)).not.toHaveProperty('public');
  }
});
