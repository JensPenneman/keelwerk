import type { FieldDef, OwnRef } from '../fields/field-def.ts';
import type { NoFlags, WithFlag } from '../fields/field-flags.ts';

export type Text = FieldDef<string, NoFlags, null, 'string'>;
export type OptionalText = FieldDef<string, WithFlag<NoFlags, 'optional', true>, null, 'string'>;
export type UniqueText = FieldDef<
  string,
  WithFlag<WithFlag<WithFlag<NoFlags, 'unique', true>, 'merge', 'exclusive'>, 'personal', false>,
  null,
  'string'
>;
export type Count = FieldDef<number, NoFlags, null, 'integer'>;
export type OptionalCount = FieldDef<number, WithFlag<NoFlags, 'optional', true>, null, 'integer'>;
export type OptionalDocument = FieldDef<
  Record<string, unknown>,
  WithFlag<NoFlags, 'optional', true>,
  null,
  'json'
>;
export type HiddenOptionalDocument = FieldDef<
  Record<string, unknown>,
  WithFlag<WithFlag<NoFlags, 'optional', true>, 'hidden', true>,
  null,
  'json'
>;
export type HiddenOptionalText = FieldDef<
  string,
  WithFlag<WithFlag<NoFlags, 'optional', true>, 'hidden', true>,
  null,
  'string'
>;
export type DefaultedCount = FieldDef<
  number,
  WithFlag<NoFlags, 'defaulted', true>,
  null,
  'integer'
>;
export type Moment = FieldDef<Temporal.Instant, NoFlags, null, 'instant'>;
export type OptionalMoment = FieldDef<
  Temporal.Instant,
  WithFlag<NoFlags, 'optional', true>,
  null,
  'instant'
>;
export type OwnId<E extends string> = FieldDef<never, NoFlags, OwnRef<E>, 'ref'>;
export type OptionalOwnId<E extends string> = FieldDef<
  never,
  WithFlag<NoFlags, 'optional', true>,
  OwnRef<E>,
  'ref'
>;
export type Status = FieldDef<
  'active' | 'suspended',
  WithFlag<NoFlags, 'defaulted', true>,
  null,
  'enum'
>;
export type NoSet = { readonly set: false };
export type NoCreate = { readonly create: false };
