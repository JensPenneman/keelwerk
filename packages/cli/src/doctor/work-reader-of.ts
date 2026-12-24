import type { Unit } from '@keelwerk/core';
import { doctorReadBounds } from './doctor-read-bounds.ts';
import { messageOf } from './message-of.ts';
import type {
  ConsumerLeaseFact,
  DeadLetterFact,
  ParkedStreamsFact,
  WorkReader,
  WorkSource,
} from './work-reader.ts';

/** What one source answers to `fn`, one source after the other; a failed read is told with the label of its namespace. */
async function eachSource<T>(
  sources: readonly WorkSource[],
  fn: (unit: Unit, label: string) => Promise<T>,
): Promise<readonly T[]> {
  const answers: T[] = [];
  for (const { label, source } of sources) {
    try {
      answers.push(await source.read((unit) => fn(unit, label)));
    } catch (error) {
      throw new Error(`${label}: ${messageOf(error)}`);
    }
  }
  return answers;
}

/** The work of the namespaces of every placement, read one namespace at a time. */
export function workReaderOf(
  sources: readonly WorkSource[],
  now: () => Temporal.Instant,
): WorkReader {
  const { pageSize } = doctorReadBounds;
  return {
    async deadLetters(): Promise<readonly DeadLetterFact[]> {
      const perNamespace = await eachSource(sources, async (unit, namespace) => {
        const dead = new Map<string, number>();
        for (const row of await unit.jobs.stats()) {
          dead.set(row.queue, (dead.get(row.queue) ?? 0) + row.dead);
        }
        return [...dead]
          .filter(([, count]) => count > 0)
          .toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
          .map(([queue, count]) => ({ namespace, queue, dead: count }));
      });
      return perNamespace.flat();
    },
    async parkedStreams(): Promise<ParkedStreamsFact> {
      const perNamespace = await eachSource(sources, async (unit, namespace) => {
        const rows = await unit.consumers.parkedStreams(pageSize + 1);
        const streams = new Map<string, number>();
        for (const row of rows.slice(0, pageSize)) {
          streams.set(row.consumer, (streams.get(row.consumer) ?? 0) + 1);
        }
        return {
          counts: [...streams].map(([consumer, count]) => ({
            namespace,
            consumer,
            streams: count,
          })),
          more: rows.length > pageSize,
        };
      });
      return {
        counts: perNamespace.flatMap((one) => one.counts),
        more: perNamespace.some((one) => one.more),
      };
    },
    async consumerLeases(): Promise<readonly ConsumerLeaseFact[]> {
      const perNamespace = await eachSource(sources, async (unit, namespace) =>
        (await unit.consumers.leases()).map((row) => ({
          namespace,
          consumer: row.consumer,
          expiredForMs: now().epochMilliseconds - row.expiresAt.epochMilliseconds,
        })),
      );
      return perNamespace.flat();
    },
  };
}
