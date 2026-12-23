import { field } from '../fields/field.ts';
import type { FieldDef } from '../fields/field-def.ts';
import type { NoFlags } from '../fields/field-flags.ts';
import type { Shape } from '../fields/shape.ts';
import type { Empty } from '../types/empty.ts';
import { configPrefixOf } from './config-prefix-of.ts';
import { defineEntity, type Entity } from './define-entity.ts';

/** The generated actions the notice entity switches off: `config.get` and `config.set` stand in their place. */
export interface ConfigNoticeGenerated {
  readonly get: false;
  readonly query: false;
  readonly changes: false;
  readonly queryChanges: false;
  readonly set: false;
  readonly watch: false;
}

/**
 * The notice row's fields: the members the last change set, and how many changes the tenant made.
 * A type literal, not an interface: an entity's fields need the index signature of `ShapeFields`.
 */
export type ConfigNoticeFields = {
  readonly fields: FieldDef<readonly string[], NoFlags, null, 'list'>;
  readonly revision: FieldDef<number, NoFlags, null, 'integer'>;
};

/** The `config` entity the core adds to a base with `configAccess` and a config shape (G10); `config` is that shape. */
export type ConfigEntity<C extends Shape> = Entity<
  string,
  ConfigNoticeFields,
  Empty,
  'chain',
  ConfigNoticeGenerated,
  Empty
> & { readonly config: C };

/** The `config` entity of module `moduleId`: one notice row per tenant, every generated action off, `config` its shape. */
export function configEntityOf<C extends Shape>(moduleId: string, config: C): ConfigEntity<C> {
  const notice: Entity<string, ConfigNoticeFields, Empty, 'chain', ConfigNoticeGenerated, Empty> =
    defineEntity({
      prefix: configPrefixOf(moduleId),
      fields: { fields: field.list(field.string()), revision: field.integer() },
      tenancy: 'tenant',
      generated: {
        get: false,
        query: false,
        changes: false,
        queryChanges: false,
        set: false,
        watch: false,
      },
    });
  return { ...notice, config };
}
