import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerFile } from './ledger-file.ts';
import { ledgerWriteLimit } from './ledger-write-limit.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { readLedger } from './read-ledger.ts';

const scopeId = '0192f3a0-0000-7000-8000-000000000001';
const anchor = (position: number, scope = scopeId): LedgerRecord => ({
  type: 'anchor',
  scopeId: scope,
  position: String(position),
  hash: 'ab'.repeat(32),
  stream: { type: 'library.book', id: '0192f3a0-0000-7000-8000-0000000000b1' },
  recordedAt: '2026-11-05T10:00:00Z',
  writer: { process: '0192f3a0-0000-7000-8000-0000000000c1', build: 'cd'.repeat(32) },
});
const mark = `${ledgerWriteMark}\n`;
const line = (record: LedgerRecord): string => `${encodeLedgerRecord(record)}\n`;
const link = (previous: string): string => `{"previous":"${previous}","type":"link"}\n`;
/** The bytes of one write of one anchor: the mark and its line. */
const oneWrite = Buffer.byteLength(mark + line(anchor(1)));

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

async function fileIn(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'kw-ledger-'));
  directories.push(directory);
  return join(directory, 'ledger.log');
}

async function positionsOf(path: string): Promise<number[]> {
  const found: number[] = [];
  for await (const record of readLedger(path))
    if (record.type === 'anchor') found.push(Number(record.position));
  return found;
}

describe('the size limit of a generation, exactly (S-88)', () => {
  test('a file holding exactly maxBytes rolls before the next batch', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: oneWrite });
    await sink.append([anchor(1)]);
    await sink.append([anchor(2)]);
    expect(await readFile(path, 'utf8')).toBe(mark + line(anchor(1)));
    expect(await readFile(`${path}.1`, 'utf8')).toBe(link('ledger.log') + mark + line(anchor(2)));
  });

  test('a file one byte under maxBytes takes the next batch', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: oneWrite + 1 });
    await sink.append([anchor(1)]);
    await sink.append([anchor(2)]);
    expect(await stat(`${path}.1`).catch(() => undefined)).toBeUndefined();
    expect(await positionsOf(path)).toEqual([1, 2]);
  });

  test('a generation holding exactly maxBytes after its link line rolls', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: oneWrite });
    for (const n of [1, 2, 3]) await sink.append([anchor(n)]);
    expect(await readFile(`${path}.1`, 'utf8')).toBe(link('ledger.log') + mark + line(anchor(2)));
    expect(await readFile(`${path}.2`, 'utf8')).toBe(link('ledger.log.1') + mark + line(anchor(3)));
  });
});

describe('the write limit, exactly', () => {
  /** An anchor whose line, its line feed included, is exactly `bytes` long. */
  const sized = (position: number, bytes: number): LedgerRecord =>
    anchor(position, scopeId + 'x'.repeat(bytes - Buffer.byteLength(line(anchor(position)))));
  const room = ledgerWriteLimit - Buffer.byteLength(mark);

  test('a record that fills one write with the mark is written; one byte more refuses', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    const fits = sized(1, room);
    await sink.append([fits]);
    expect(await readFile(path, 'utf8')).toBe(mark + line(fits));
    await expect(sink.append([sized(2, room + 1)])).rejects.toMatchObject({
      code: 'core.internal',
    });
    expect(Buffer.byteLength(await readFile(path, 'utf8'))).toBe(ledgerWriteLimit);
  });

  test('a batch that fills one write exactly is one write', async () => {
    const path = await fileIn();
    const small = anchor(2);
    const big = sized(1, room - Buffer.byteLength(line(small)));
    await ledgerFile({ path }).append([big, small]);
    expect(await readFile(path, 'utf8')).toBe(mark + line(big) + line(small));
  });
});

describe('the stated limits of the generations (S-88)', () => {
  test('a missing newest generation goes unseen by a read', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    for (const n of [1, 2, 3]) await sink.append([anchor(n)]);
    await rm(`${path}.2`);
    expect(await positionsOf(path)).toEqual([1, 2]);
  });

  test('a sink without maxBytes after a roll appends to the file, which a read takes first', async () => {
    const path = await fileIn();
    const rolling = ledgerFile({ path, maxBytes: 1 });
    await rolling.append([anchor(1)]);
    await rolling.append([anchor(2)]);
    await ledgerFile({ path }).append([anchor(3)]);
    expect(await positionsOf(path)).toEqual([1, 3, 2]);
  });
});
