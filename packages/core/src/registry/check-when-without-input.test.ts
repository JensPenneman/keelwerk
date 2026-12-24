import { describe, expect, test } from 'vitest';
import { appOf, makeModule, shop, shopBase, widget } from '../../test/registry-kit.ts';
import { defineRule } from '../dsl/define-rule.ts';
import { buildRegistry } from './build-registry.ts';

type When = (context: unknown, input: unknown) => boolean;

/** The problem codes of an app that adds one deny with a `when` over the given subject. */
function codesWith(subject: object, when: When): readonly string[] {
  const added = {
    id: 'app.gate',
    module: 'app',
    effect: 'deny',
    subject,
    actions: ['*'],
    principal: ['user'],
    when,
    reason: 'Not now.',
    disabled: false,
  };
  const registry = buildRegistry(appOf([shop], { policies: { add: [added] } }));
  return registry.problems.map((problem) => problem.code);
}

const unguarded: When = (_context, input) =>
  (input as { values: { apiKey?: string } }).values.apiKey !== undefined;
const guarded: When = (_context, input) =>
  (input as { values?: { apiKey?: string } } | undefined)?.values?.apiKey !== undefined;

describe('defining the app runs a when once without an input (section 8.1)', () => {
  test('a rule over a selector whose when reads the input without a guard is refused', () => {
    expect(codesWith({ kinds: ['command'] }, unguarded)).toContain('whenFailsWithoutInput');
  });

  test("a rule over an entity's actions whose when reads the input without a guard is refused", () => {
    expect(codesWith({ module: 'shop', entity: 'widget' }, unguarded)).toContain(
      'whenFailsWithoutInput',
    );
  });

  test('a when that reads the input as optional is accepted', () => {
    expect(codesWith({ kinds: ['command'] }, guarded)).not.toContain('whenFailsWithoutInput');
  });

  test('a rule over a module-level action is not run when the app is defined', () => {
    expect(codesWith({ module: 'shop' }, unguarded)).not.toContain('whenFailsWithoutInput');
  });

  test('a rule disabled by the app is not run', () => {
    const spec = { effect: 'deny', when: unguarded, reason: 'Not now.' };
    const frozen = makeModule(
      { id: 'shop', entities: { widget } },
      {
        policies: {
          frozen: defineRule(shopBase as never, { kinds: ['command'] } as never, spec as never),
        },
      },
    );
    const codes = (options: object) =>
      buildRegistry(appOf([frozen], options)).problems.map((problem) => problem.code);
    expect(codes({})).toContain('whenFailsWithoutInput');
    expect(codes({ policies: { disable: ['shop.frozen'] } })).not.toContain(
      'whenFailsWithoutInput',
    );
  });
});
