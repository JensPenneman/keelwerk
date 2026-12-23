import type { StorageRow } from '../storage/storage-row.ts';

/**
 * The start row of a tenant's notice row (G10): the row as it is before any `config.set`, with the
 * tenant's id, `fields` empty and `revision` 0. Nothing is stored yet, so it has no version and no
 * times. The first set creates the stored row with these values; while none is stored, the rules
 * judge a set as a change of this row and `config.get` as a read of it.
 */
export function configStartRow(tenantId: string): StorageRow {
  return { id: tenantId, fields: [], revision: 0 };
}
