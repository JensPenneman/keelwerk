import { describe, expect, test } from 'vitest';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import { field } from '../fields/field.ts';
import { shape } from '../fields/shape.ts';
import { defineEntity } from './define-entity.ts';
import { defineModuleBase } from './define-module-base.ts';
import { isConfigEntity } from './is-config-entity.ts';

const config = shape({ greeting: field.string().default('hello') });
const configAccess = { level: 'tenant', edit: 'policy' } as const;
const note = defineEntity({ prefix: 'note', fields: { text: field.string() } });

describe('the config entity of a base (G10)', () => {
  test('defineModuleBase adds the entity with the derived prefix', () => {
    const base = defineModuleBase({
      id: 'm2-parts',
      version: '0.1.0',
      config,
      configAccess,
      entities: { note },
    });
    const entity = base.entities.config;
    expect(entity.prefix).toBe('cfg_m_parts');
    expect(entity.config).toBe(config);
    expect(entity.tenancy).toBe('tenant');
    expect(entity.history).toBe('chain');
    expect(Object.keys(entity.fields)).toEqual(['fields', 'revision']);
    expect(entity.fields.fields.kind).toBe('list');
    expect(entity.fields.fields.inner?.kind).toBe('string');
    expect(entity.fields.revision.kind).toBe('integer');
    expect(entity.generated).toEqual({
      get: false,
      query: false,
      changes: false,
      queryChanges: false,
      set: false,
      watch: false,
    });
    expect(base.entities.note).toBe(note);
    expect(base.config).toBe(config);
  });

  test('a base with configAccess and no entities gains the entity alone', () => {
    const base = defineModuleBase({ id: 'knobs', version: '0.1.0', config, configAccess });
    expect(Object.keys(base.entities)).toEqual(['config']);
    expect(base.entities.config.prefix).toBe('cfg_knobs');
  });

  test('a base without configAccess or without config is returned as it is', () => {
    const withoutAccess = { id: 'knobs', version: '0.1.0', config, entities: { note } } as const;
    expect(defineModuleBase(withoutAccess)).toBe(withoutAccess);
    const withoutConfig = {
      id: 'knobs',
      version: '0.1.0',
      configAccess,
      entities: { note },
    } as const;
    expect(defineModuleBase(withoutConfig)).toBe(withoutConfig);
  });

  test('refuses an own config entity with configAccess (configEntityTaken)', () => {
    for (const own of [{ config, configAccess }, { configAccess }]) {
      try {
        defineModuleBase({ id: 'knobs', version: '0.1.0', ...own, entities: { config: note } });
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(KeelwerkError);
        expect((error as KeelwerkError).details).toEqual({
          code: 'configEntityTaken',
          severity: 'error',
          message:
            "'knobs' declares an entity 'config' and configAccess; the core adds the config entity itself.",
          module: 'knobs',
          ref: 'knobs.config',
        });
      }
    }
  });

  test('an own entity named config without configAccess is accepted', () => {
    const base = defineModuleBase({
      id: 'knobs',
      version: '0.1.0',
      config,
      entities: { config: note },
    });
    expect(base.entities.config).toBe(note);
  });

  test('isConfigEntity knows the added entity by its config shape', () => {
    const base = defineModuleBase({ id: 'knobs', version: '0.1.0', config, configAccess });
    expect(isConfigEntity(base.entities.config)).toBe(true);
    expect(isConfigEntity(note)).toBe(false);
    expect(isConfigEntity({ config: { fields: {} } })).toBe(false);
    expect(isConfigEntity({ config: null })).toBe(false);
    expect(isConfigEntity({ config: 'shape' })).toBe(false);
  });
});
