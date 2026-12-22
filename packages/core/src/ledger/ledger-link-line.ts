import { basename } from 'node:path';
import { canonicalizeJson } from '../json/canonicalize-json.ts';
import type { LedgerLinkRecord } from './ledger-link-record.ts';

/** The first line of generation `generation` (from 1) of the ledger file at `path`, with its line feed. */
export function ledgerLinkLine(path: string, generation: number): string {
  const previous = generation === 1 ? basename(path) : `${basename(path)}.${generation - 1}`;
  return `${canonicalizeJson({ type: 'link', previous } satisfies LedgerLinkRecord)}\n`;
}
