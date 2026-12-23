import {
  defineApp,
  defineModule,
  defineModuleBase,
  deriveSurface,
  field,
  shape,
} from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { buildGraphqlSchema } from '../src/schema/build-graphql-schema.ts';

/** A module whose tenants set its configuration, a secret among it, through config.get and config.set. */
const knobs = defineModuleBase({
  id: 'knobs',
  version: '0.1.0',
  config: shape({ greeting: field.string().default('hello'), key: field.secret().optional() }),
  configAccess: { level: 'tenant', edit: 'policy' },
});
const app = defineApp({ id: 'knobs', modules: [defineModule(knobs, {})] });

describe('the entity types of a schema', () => {
  test("a tenant's configuration rows and a module's notice row have no type: no field returns them", () => {
    const { schema } = buildGraphqlSchema(deriveSurface(app, '2026-11-04').surface);
    expect(schema.getType('CoreTenantConfig')).toBeUndefined();
    expect(schema.getType('KnobsConfig')).toBeUndefined();
    expect(String(schema.getQueryType()?.getFields().knobsConfigGet?.type)).toBe(
      'KnobsConfigGetOutput',
    );
    expect(String(schema.getMutationType()?.getFields().knobsConfigSet?.type)).toBe(
      'KnobsConfigSetResult',
    );
  });
});
