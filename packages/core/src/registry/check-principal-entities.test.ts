import { describe, expect, test } from 'vitest';
import { checkPrincipalEntities } from './check-principal-entities.ts';
import type { ComposableApp } from './composable-app.ts';
import type { Registry } from './registry.ts';

const app = {} as ComposableApp;
const point = 'core.principalResolvers';

/** A registry with one entity per given `principal`, and the given fills. */
function registryOf(
  principals: readonly (string | undefined)[],
  fills: readonly { readonly fill: unknown; readonly module?: string; readonly bound?: boolean }[],
): Registry {
  return {
    entities: new Map(
      principals.map((principal, index) => [`m.e${index}`, { descriptor: { principal } }]),
    ),
    fills: new Map([
      [point, fills.map((one) => ({ point, module: 'keys', bound: false, ...one }))],
    ]),
  } as unknown as Registry;
}

const problem = expect.objectContaining({
  code: 'principalEntityMissing',
  severity: 'error',
  ref: 'keys.key',
  module: 'keys',
});

describe('checkPrincipalEntities', () => {
  test.each([
    ['an entity names it', ['keys.key'], { id: 'keys.key' }, []],
    ['it says rows: null', [], { id: 'keys.key', rows: null }, []],
    ['no entity names it', [undefined], { id: 'keys.key' }, [problem]],
    ['an entity names another', ['keys.other'], { id: 'keys.key' }, [problem]],
    ['rows is there and not null', [], { id: 'keys.key', rows: undefined }, [problem]],
  ])('a resolver where %s', (_name, principals, fill, expected) => {
    expect(checkPrincipalEntities(app, registryOf(principals, [{ fill }]))).toEqual(expected);
  });

  test('every resolver of a list is looked at, and the message names both declarations', () => {
    const fill = [{ id: 'keys.first', rows: null }, { id: 'keys.key' }];
    const problems = checkPrincipalEntities(app, registryOf([], [{ fill }]));
    expect(problems).toEqual([problem]);
    expect(problems[0]?.message).toContain("`principal: 'keys.key'`");
    expect(problems[0]?.message).toContain('`rows: null`');
  });

  test('a resolver of the core is exempt, and a bound fill is not built', () => {
    const bound = () => {
      throw new Error('built');
    };
    const registry = registryOf(
      [],
      [
        { fill: { id: 'core.operator' }, module: 'core' },
        { fill: bound, bound: true },
      ],
    );
    expect(checkPrincipalEntities(app, registry)).toEqual([]);
  });
});
