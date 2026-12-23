import type { LedgerRecord } from '../kernel/ledger-record.ts';
import type { LedgerLine } from './ledger-line.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { parseLedgerLine } from './parse-ledger-line.ts';

const knownTypes = [
  'anchor',
  'erasure',
  'erasureCompleted',
  'keyTombstone',
] as const satisfies readonly LedgerRecord['type'][];

/**
 * What one line of a ledger file is (S-34, WP-81). A line that ends with the write mark and holds
 * something before it was cut off by a write that failed. A broken line is one that cannot be a
 * record: not JSON, not an object, or a known type with a member missing. A type this release does
 * not know is skipped.
 */
export function ledgerLineOf(line: string): LedgerLine {
  if (line.endsWith(ledgerWriteMark)) {
    return { kind: line === ledgerWriteMark ? 'mark' : 'torn' };
  }
  if (line === '') return { kind: 'skip' };
  const record = parseLedgerLine(line);
  if (record !== undefined) return { kind: 'record', record };
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return { kind: 'broken' };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { kind: 'broken' };
  }
  const type: unknown = Reflect.get(value, 'type');
  return { kind: knownTypes.some((known) => known === type) ? 'broken' : 'skip' };
}
