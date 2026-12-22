import { errors } from '../errors/errors.ts';
import type { ControlStore } from './control-store.ts';
import { findControlRows } from './find-control-rows.ts';

/** The backend id and its tenants' ids, archived rows included; `not_found` for an unknown backend. */
export async function backendScopeIds(
  store: ControlStore,
  backendId: string,
): Promise<readonly string[]> {
  const [backend] = await findControlRows(store, 'core.backend', { id: backendId }, true);
  if (backend === undefined) throw errors.not_found(`The backend ${backendId} is not known.`);
  const tenants = await findControlRows(store, 'core.tenant', { backendId }, true);
  return [backendId, ...tenants.map((row) => String(row.id))];
}
