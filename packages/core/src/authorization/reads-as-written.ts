import type { FieldKind } from '../storage/field-kind.ts';

const kinds: ReadonlySet<ExportKind | undefined> = new Set([
  undefined,
  'string',
  'text',
  'enum',
  'subject',
  'timeZone',
  'integer',
  'serial',
  'float',
  'boolean',
]);

/**
 * What the client export reads of a field: its kind, `personal` for a personal field of any kind,
 * `wide` for a wide integer, `absent` for a field a client's row does not carry under this name. A set
 * or a list whose items have a wire text of their own is of the kind of its items.
 */
export type ExportKind = FieldKind | 'personal' | 'wide' | 'absent';

/**
 * Whether a client's row carries one value of this kind as a rule writes it; every other kind has a
 * wire text of its own. A `personal` field is not among them: it compares by its normaliser, which a
 * client lacks. Neither is a set or a list, which CASL's matcher compares item by item.
 */
export function readsAsWritten(kind: ExportKind | undefined): boolean {
  return kinds.has(kind);
}
