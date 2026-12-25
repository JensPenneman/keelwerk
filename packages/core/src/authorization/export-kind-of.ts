import type { EntityDescriptor } from '../storage/entity-descriptor.ts';
import { type ExportKind, readsAsWritten } from './reads-as-written.ts';

/**
 * What the client export reads of a field of an entity (section 8.7); a hidden or sealed field and a
 * path into another value are `absent`, and a system field or an unknown entity gives `undefined`.
 */
export function exportKindOf(
  entity: EntityDescriptor | undefined,
  name: string,
): ExportKind | undefined {
  if (name.includes('.')) return 'absent';
  const field = entity?.fields[name];
  if (field === undefined) return undefined;
  if (field.hidden !== false || field.sealed) return 'absent';
  if (field.personal !== false) return 'personal';
  const item = field.inner ?? field;
  if (item.constraints.wide === true) return 'wide';
  return readsAsWritten(item.kind) ? field.kind : item.kind;
}
