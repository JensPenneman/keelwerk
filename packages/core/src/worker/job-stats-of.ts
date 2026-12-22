import type { WorkClassStats } from '../storage/work-class-stats.ts';
import type { QueueSource } from './queue-source.ts';

/** `JobStore.stats` of every source in a read-only namespace unit each (reason 'stats'), in parallel, in source order. */
export function jobStatsOf(
  sources: readonly QueueSource[],
  selector: { readonly queue?: string; readonly scopeIds?: readonly string[] },
): Promise<readonly { readonly namespace: string; readonly stats: readonly WorkClassStats[] }[]> {
  return Promise.all(
    sources.map(async (source) => ({
      namespace: source.namespace.id,
      stats: await source.handle.adapter.unit(
        source.namespace,
        { level: 'namespace', reason: 'stats' },
        (unit) => unit.jobs.stats(selector.queue, selector.scopeIds),
        { readOnly: true },
      ),
    })),
  );
}
