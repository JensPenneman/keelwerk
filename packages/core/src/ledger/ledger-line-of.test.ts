import { describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerLineOf } from './ledger-line-of.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';

const anchor: LedgerRecord = {
  type: 'anchor',
  scopeId: '0192f3a0-0000-7000-8000-000000000001',
  position: '1',
  hash: 'ab'.repeat(32),
  stream: { type: 'library.book', id: '0192f3a0-0000-7000-8000-0000000000b1' },
  recordedAt: '2026-11-05T10:00:00Z',
  writer: { process: '0192f3a0-0000-7000-8000-0000000000c1', build: 'cd'.repeat(32) },
};

describe('what a line of a ledger file is', () => {
  test('a record', () => {
    expect(ledgerLineOf(encodeLedgerRecord(anchor))).toEqual({ kind: 'record', record: anchor });
  });

  test.each(['', '{"previous":"ledger.log","type":"link"}', '{"type":"future"}'])(
    'the line %j is skipped',
    (line) => {
      expect(ledgerLineOf(line)).toEqual({ kind: 'skip' });
    },
  );

  test('a lone write mark is a mark', () => {
    expect(ledgerLineOf(ledgerWriteMark)).toEqual({ kind: 'mark' });
  });

  test('a line that ends with the write mark is torn', () => {
    expect(ledgerLineOf(`{"type":"anch${ledgerWriteMark}`)).toEqual({ kind: 'torn' });
  });

  test.each(['garbage', '{"type":"anch', '[1]', '"text"', 'null', '{"type":"anchor"}'])(
    'the line %j is broken',
    (line) => {
      expect(ledgerLineOf(line)).toEqual({ kind: 'broken' });
    },
  );

  test('every known type with a member missing is broken', () => {
    const types: Record<LedgerRecord['type'], true> = {
      anchor: true,
      erasure: true,
      erasureCompleted: true,
      keyTombstone: true,
    };
    for (const type of Object.keys(types)) {
      expect(ledgerLineOf(JSON.stringify({ type }))).toEqual({ kind: 'broken' });
    }
  });
});
