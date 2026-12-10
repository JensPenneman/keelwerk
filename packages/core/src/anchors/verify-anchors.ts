import type { ScopeTarget } from '../invoker/scope-target.ts';
import type { LedgerSink } from '../kernel/ledger-sink.ts';
import type { AnchorFinding } from './anchor-finding.ts';
import type { AnchorRecord } from './newest-anchors.ts';
import { verifyNewestAnchor } from './verify-newest-anchor.ts';

/** What `verifyAnchors` found. */
export interface AnchorVerdict {
  /** Anchors compared: the newest anchor of each anchored stream, each distinct hash once where sinks disagree at that position. */
  readonly checked: number;
  /** Scopes the ledger has anchors for that `resolve` did not answer (deleted or not served here). */
  readonly unresolved: readonly string[];
  readonly findings: readonly AnchorFinding[];
}

/**
 * Compares the chain with the anchors of the ledger sinks (section 15.1.8): the event at the
 * newest anchored position of each anchored stream must exist with the anchored hash and stream,
 * and the scope's head must be at or past its newest anchor, so a chain rewritten or rewound inside
 * the placement is found even when its links are consistent, with one read per anchored stream.
 * Read-only; `keelwerk db verify` fails on any finding and `keelwerk doctor` lists the scopes of
 * the `behind` ones.
 */
export async function verifyAnchors(
  sinks: readonly LedgerSink[],
  resolve: (scopeIds: ReadonlySet<string>) => Promise<ReadonlyMap<string, ScopeTarget>>,
): Promise<AnchorVerdict> {
  const byScope = new Map<string, Map<string, AnchorRecord[]>>();
  for (const sink of sinks) {
    for await (const record of sink.read()) {
      if (record.type !== 'anchor') continue;
      const streams = byScope.get(record.scopeId) ?? new Map<string, AnchorRecord[]>();
      byScope.set(record.scopeId, streams);
      const key = `${record.stream.type}\u0000${record.stream.id}`;
      const held = streams.get(key);
      if (held === undefined || BigInt(record.position) > BigInt(held[0]?.position ?? 0)) {
        streams.set(key, [record]);
      } else if (
        record.position === held[0]?.position &&
        !held.some((other) => other.hash === record.hash)
      ) {
        held.push(record);
      }
    }
  }
  const targets =
    byScope.size === 0 ? new Map<string, ScopeTarget>() : await resolve(new Set(byScope.keys()));
  const findings: AnchorFinding[] = [];
  const unresolved: string[] = [];
  let checked = 0;
  for (const [scopeId, streams] of byScope) {
    const target = targets.get(scopeId);
    if (target === undefined) {
      unresolved.push(scopeId);
      continue;
    }
    const anchors = [...streams.values()].flat().toSorted((a, b) => {
      const gap = BigInt(a.position) - BigInt(b.position);
      return gap < 0n ? -1 : gap > 0n ? 1 : 0;
    });
    await target.handle.adapter.unit(
      target.namespace,
      target.scope,
      async (unit) => {
        let last: AnchorFinding | undefined;
        for (const anchor of anchors) {
          checked += 1;
          last = await verifyNewestAnchor(unit.events, anchor);
          if (last !== undefined) findings.push(last);
        }
        const newest = anchors.at(-1);
        if (newest !== undefined && last?.kind === 'missing') {
          const head = await unit.events.head();
          if ((head ?? 0n) < BigInt(newest.position)) {
            findings.push({
              kind: 'behind',
              scopeId,
              head: head === null ? null : head.toString(),
              newest: newest.position,
            });
          }
        }
      },
      { readOnly: true },
    );
  }
  return { checked, unresolved, findings };
}
