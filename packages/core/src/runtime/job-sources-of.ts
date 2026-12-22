import type { ControlStore } from '../control/control-store.ts';
import { findControlRows } from '../control/find-control-rows.ts';
import type { InvokerOptions } from '../invoker/invoker-options.ts';
import type { PlacementHandle } from '../invoker/placement-handle.ts';
import type { QueueSource } from '../worker/queue-source.ts';
import { queueSources } from './queue-sources.ts';
import type { ServedApp } from './served-app.ts';

/** The namespaces of the job queries, read per call: `queueSources` over the `core.placement` rows (name to id) and the handles `placement(name)` answers. */
export async function jobSourcesOf(
  store: ControlStore,
  served: ReadonlyMap<string, ServedApp>,
  placement: InvokerOptions['placement'],
): Promise<readonly QueueSource[]> {
  const rows = await findControlRows(store, 'core.placement', {});
  const placementIds = new Map<string, string>();
  const placements = new Map<string, PlacementHandle>();
  for (const row of rows) {
    const name = String(row.name);
    placementIds.set(name, String(row.id));
    const handle = placement(name);
    if (handle !== undefined) placements.set(name, handle);
  }
  return queueSources({
    connected: { control: store, placementIds, placements },
    apps: served,
  });
}
