import { describe, expect, test } from 'vitest';
import { contracts } from '../../src/dsl/contracts.ts';
import { defineApp } from '../../src/dsl/define-app.ts';
import { extensionPoint } from '../../src/dsl/extension-point.ts';
import { buildRegistry } from '../../src/registry/build-registry.ts';
import { checkContractProviders } from '../../src/registry/check-contract-providers.ts';
import { checkExtensionCardinality } from '../../src/registry/check-extension-cardinality.ts';
import { checkOwnModuleRuleIds } from '../../src/registry/check-own-module-rule-ids.ts';
import type { ComposableApp } from '../../src/registry/composable-app.ts';
import { m2ComposeChecks } from '../../src/registry/m2-compose-checks.ts';
import type { Registry } from '../../src/registry/registry.ts';
import { composePhase } from '../../src/runtime/compose-phase.ts';
import { accounts } from '../fixtures/modules/accounts/src/module.generated.ts';
import { auth } from '../fixtures/modules/auth/src/module.generated.ts';
import { hooks } from '../fixtures/modules/hooks/src/module.generated.ts';
import { m2Parts } from '../fixtures/modules/m2-parts/src/module.generated.ts';
import { teams } from '../fixtures/modules/teams/src/module.generated.ts';
import { addedRule, appOf, contributionTo, makeModule, shop } from '../registry-kit.ts';

function bootOf(app: ComposableApp, registry: Registry = buildRegistry(app)): unknown {
  return composePhase(
    {
      apps: [{ ...app, registry }],
      infrastructure: [],
      control: { adapter: 'memory' },
      placements: {},
    } as never,
    { role: 'serve', listen: false } as never,
  );
}

const hostWith = (points: object) => makeModule({ id: 'host', extensionPoints: points });
const fillerOf = (host: ReturnType<typeof hostWith>, slot: string, values: readonly unknown[]) =>
  makeModule(
    { id: 'filler', requires: [host], contributions: { toHost: contributionTo(host, {}) } },
    { contributes: { toHost: { extensionPoints: { [slot]: values } } } },
  );
const emptySlot = () => appOf([hostWith({ slot: extensionPoint.set<number>({ min: 1 }) })]);

describe('extension point cardinality (G14)', () => {
  test('a set point with min 1 and no filler warns at compose and is refused at boot', () => {
    const host = hostWith({ slot: extensionPoint.set<number>({ min: 1 }) });
    const app = appOf([host]);
    const problems = buildRegistry(app).problems.filter(
      (problem) => problem.code === 'emptyExtensionPoints',
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ severity: 'warning', ref: 'host.slot' });
    expect(() => defineApp({ id: 'subject', modules: [host] } as never)).not.toThrow();
    expect(() => bootOf(app)).toThrow(
      /emptyExtensionPoints: 'host\.slot' has 0 of the 1 fillers it needs\./,
    );
  });

  test('a single point without min needs a filler at boot; one declared with min 0 boots empty', () => {
    const required = appOf([hostWith({ required: extensionPoint.single<number>() })]);
    expect(() => bootOf(required)).toThrow(
      /emptyExtensionPoints: 'host\.required' has 0 of the 1 fillers it needs\./,
    );
    const optional = appOf([hostWith({ optional: extensionPoint.single<number>({ min: 0 }) })]);
    expect((bootOf(optional) as { apps: unknown[] }).apps).toHaveLength(1);
  });

  test('a filled slot boots', () => {
    const host = hostWith({ slot: extensionPoint.set<number>({ min: 1 }) });
    const app = appOf([host, fillerOf(host, 'slot', [1])]);
    expect((bootOf(app) as { apps: unknown[] }).apps).toHaveLength(1);
  });

  test('the boot judges the fills of the served registry, not the warnings of compose', () => {
    const app = emptySlot();
    const built = buildRegistry(app);
    const filled: Registry = {
      ...built,
      fills: new Map([
        ...built.fills,
        ['host.slot', [{ point: 'host.slot', module: 'x', bound: false, fill: 1 }]],
      ]),
    };
    expect(built.problems.some((problem) => problem.code === 'emptyExtensionPoints')).toBe(true);
    expect((bootOf(app, filled) as { apps: unknown[] }).apps).toHaveLength(1);

    const host = hostWith({ slot: extensionPoint.set<number>({ min: 1 }) });
    const full = appOf([host, fillerOf(host, 'slot', [1])]);
    const clean = buildRegistry(full);
    const emptied: Registry = { ...clean, fills: new Map([['host.slot', []]]) };
    expect(() => bootOf(full, emptied)).toThrow(/emptyExtensionPoints/);
  });

  test('a single point with two fillers stays the compose error singleExtensionPointFillers', () => {
    const host = hostWith({ slot: extensionPoint.single<number>() });
    expect(() =>
      defineApp({ id: 'subject', modules: [host, fillerOf(host, 'slot', [1, 2])] } as never),
    ).toThrow(/singleExtensionPointFillers/);
  });
});

describe('contracts provided twice (5.2)', () => {
  const one = makeModule({ id: 'one', provides: [contracts.live] });
  const two = makeModule({ id: 'two', provides: [contracts.live] });

  test('two selected modules providing one contract are refused at defineApp', () => {
    const app = appOf([one, two]);
    expect(checkContractProviders(app)).toEqual([
      expect.objectContaining({
        code: 'contractProvidedTwice',
        severity: 'error',
        module: 'two',
        ref: 'live',
      }),
    ]);
    expect(() => defineApp({ id: 'subject', modules: [one, two] } as never)).toThrow(
      /contractProvidedTwice/,
    );
  });

  test('one provider, or one module listed twice, raises no contractProvidedTwice', () => {
    expect(checkContractProviders(appOf([one]))).toEqual([]);
    expect(checkContractProviders(appOf([one, one]))).toEqual([]);
  });
});

describe('reserved rule ids', () => {
  test('a rule whose id starts with core.ownModule. is refused at compose', () => {
    const reserved = appOf([shop], {
      policies: { add: [{ ...addedRule, id: 'core.ownModule.shop' }] },
    } as never);
    expect(checkOwnModuleRuleIds(buildRegistry(reserved).rules)).toEqual([
      expect.objectContaining({ code: 'reservedRuleIds', ref: 'core.ownModule.shop' }),
    ]);
    expect(() =>
      defineApp({
        id: 'subject',
        modules: [shop],
        policies: { add: [{ ...addedRule, id: 'core.ownModule.shop' }] },
      } as never),
    ).toThrow(/reservedRuleIds/);
    const plain = appOf([shop], { policies: { add: [addedRule] } } as never);
    expect(checkOwnModuleRuleIds(buildRegistry(plain).rules)).toEqual([]);
  });
});

describe('fixtures', () => {
  test('every fixture module composes and passes the boot cardinality check', () => {
    const apps: ComposableApp[] = [
      defineApp({ id: 'full', modules: [accounts, teams, auth, hooks] }) as never,
      appOf([m2Parts]),
    ];
    for (const app of apps) {
      const built = buildRegistry(app);
      const registry: Registry = {
        ...built,
        problems: [...built.problems, ...m2ComposeChecks.flatMap((check) => check(app, built))],
      };
      const codes = registry.problems.map((problem) => problem.code);
      expect(codes).not.toContain('contractProvidedTwice');
      expect(codes).not.toContain('reservedRuleIds');
      expect(codes).not.toContain('emptyExtensionPoints');
      expect(checkExtensionCardinality(registry.extensionPoints, registry.fills, 'error')).toEqual(
        [],
      );
    }
  });
});
