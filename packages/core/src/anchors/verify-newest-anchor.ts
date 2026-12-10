import type { EventStore } from '../events/event-store.ts';
import type { AnchorFinding } from './anchor-finding.ts';
import type { AnchorRecord } from './newest-anchors.ts';

/**
 * Compares one stream's newest anchor with the scope's chain in one read (section 15.1.8,
 * decision 454): the first event at or after the anchored position must sit at that position with
 * the anchored hash and stream. `missing` when it does not, `mismatch` on another hash or stream,
 * `undefined` when it matches. Does not read the head.
 */
export async function verifyNewestAnchor(
  events: Pick<EventStore, 'readAll'>,
  anchor: AnchorRecord,
): Promise<AnchorFinding | undefined> {
  const position = BigInt(anchor.position);
  const page = await events.readAll(position - 1n > 0n ? position - 1n : null, {
    limit: 1,
    includeTransient: true,
  });
  const event = page.events[0];
  if (event === undefined || event.position !== position) {
    return { kind: 'missing', scopeId: anchor.scopeId, position: anchor.position };
  }
  if (
    event.hash !== anchor.hash ||
    event.stream.type !== anchor.stream.type ||
    event.stream.id !== anchor.stream.id
  ) {
    return {
      kind: 'mismatch',
      scopeId: anchor.scopeId,
      position: anchor.position,
      anchoredHash: anchor.hash,
      foundHash: event.hash,
    };
  }
  return undefined;
}
