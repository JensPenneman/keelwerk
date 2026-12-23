import { describe, expectTypeOf, test } from 'vitest';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import type { ActionRef } from '../model/action-ref.ts';
import type { AppActionTree } from '../model/app-action-tree.ts';
import type { ModuleBaseType } from '../model/module-base-type.ts';
import type { Empty } from '../types/empty.ts';
import { defineApp } from './define-app.ts';
import { defineEntity } from './define-entity.ts';
import { defineModule } from './define-module.ts';
import { defineModuleBase } from './define-module-base.ts';
import { defineReaction } from './define-reaction.ts';
import { defineRule } from './define-rule.ts';

const config = shape({
  greeting: field.string().default('hello'),
  apiKey: field.secret(),
  limit: field.integer().optional(),
});
const note = defineEntity({ prefix: 'note', fields: { text: field.string() } });
const stat = defineEntity({
  prefix: 'stat',
  fields: { total: field.integer() },
  history: 'projection',
});
const knobsBase = defineModuleBase({
  id: 'knobs',
  version: '0.1.0',
  config,
  configAccess: { level: 'tenant', edit: 'policy' },
  entities: { note, stat },
});
const editors = defineRule(knobsBase, knobsBase.entities.config, {
  effect: 'allow',
  actions: ['get', 'set'],
  principal: 'user',
});
const knobs = defineModule(knobsBase, { policies: { config: { editors } } });
const app = defineApp({ id: 'knobs-app', modules: [knobs] });
type Config = AppActionTree<typeof app>['knobs']['entities']['config'];

describe('the config entity in the types (G10)', () => {
  test("a reaction on '<m>.config.changed' compiles", () => {
    defineReaction(knobsBase, { on: 'knobs.config.changed', react: () => [] });
    const plainBase = defineModuleBase({ id: 'plain', version: '0.1.0', config });
    // @ts-expect-error a base without configAccess has no config entity, so no config.changed
    defineReaction(plainBase, { on: 'plain.config.changed', react: () => [] });
  });

  test('the tree has entities.config.get and .set with B6 types', () => {
    expectTypeOf<keyof Config>().toEqualTypeOf<'get' | 'set'>();
    expectTypeOf<Config['get']>().toEqualTypeOf<{
      readonly kind: 'query';
      readonly input: Empty;
      readonly output: {
        readonly values: {
          readonly greeting: string;
          readonly apiKey: 'kw:withheld' | undefined;
          readonly limit?: number | undefined;
        };
      };
      readonly errors: never;
      readonly events: never;
      readonly execution: 'sync';
    }>();
    expectTypeOf<Config['set']>().toEqualTypeOf<{
      readonly kind: 'command';
      readonly input: {
        readonly values: {
          readonly greeting?: string | undefined;
          readonly apiKey?: string;
          readonly limit?: number | undefined;
        };
      };
      readonly output: { readonly fields: readonly string[] };
      readonly errors: never;
      readonly events: never;
      readonly execution: 'sync';
    }>();
    expectTypeOf<keyof AppActionTree<typeof app>['knobs']['entities']['stat']>().toEqualTypeOf<
      'get' | 'query' | 'changes' | 'queryChanges'
    >();
    expectTypeOf<'knobs.config.get' | 'knobs.config.set'>().toExtend<ActionRef<typeof app>>();
    expectTypeOf<'knobs.config.query'>().not.toExtend<ActionRef<typeof app>>();
  });

  test('a rule on base.entities.config naming get and set compiles', () => {
    expectTypeOf(editors.target).toEqualTypeOf<'config'>();
    expectTypeOf(editors.actions).toEqualTypeOf<readonly ['get', 'set']>();
  });

  test('a base without configAccess or without config has no config entity', () => {
    const withoutAccess = defineModuleBase({
      id: 'plain',
      version: '0.1.0',
      config,
      entities: { note },
    });
    const withoutConfig = defineModuleBase({
      id: 'parts',
      version: '0.1.0',
      configAccess: { level: 'tenant', edit: 'policy' },
      entities: { note },
    });
    expectTypeOf<keyof typeof withoutAccess.entities>().toEqualTypeOf<'note'>();
    expectTypeOf<keyof typeof withoutConfig.entities>().toEqualTypeOf<'note'>();
    expectTypeOf<keyof typeof knobsBase.entities>().toEqualTypeOf<'note' | 'stat' | 'config'>();
    expectTypeOf(knobsBase.entities.config.config).toEqualTypeOf<typeof config>();
  });

  test('a module requiring a module with a config entity, whose base is named by ModuleBaseType', () => {
    interface KnobsBase extends ModuleBaseType<typeof knobsBase> {}
    const named: KnobsBase = knobsBase;
    const user = defineModuleBase({
      id: 'user',
      version: '0.1.0',
      requires: [knobs],
      entities: { note },
    });
    expectTypeOf(named.entities.config.config).toEqualTypeOf<typeof config>();
    expectTypeOf<keyof typeof user.entities>().toEqualTypeOf<'note'>();
  });
});
