import { mkdtemp, open, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerFile } from './ledger-file.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { readLedger } from './read-ledger.ts';

const anchor = (position: number): LedgerRecord => ({
  type: 'anchor',
  scopeId: '0192f3a0-0000-7000-8000-000000000001',
  position: String(position),
  hash: 'ab'.repeat(32),
  stream: { type: 'library.book', id: '0192f3a0-0000-7000-8000-0000000000b1' },
  recordedAt: '2026-11-05T10:00:00Z',
  writer: { process: '0192f3a0-0000-7000-8000-0000000000c1', build: 'cd'.repeat(32) },
});
const mark = `${ledgerWriteMark}\n`;
const line = (position: number): string => `${encodeLedgerRecord(anchor(position))}\n`;
const link = (previous: string): string => `{"previous":"${previous}","type":"link"}\n`;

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

// Two sinks on one path stand in for two processes: separate queues, interleaved file operations.
describe('two writers on one ledger file (S-88)', () => {
  test('a writer whose generation another writer rolled moves on and loses nothing', async () => {
    const path = await fileIn();
    const a = ledgerFile({ path, maxBytes: 1 });
    const b = ledgerFile({ path, maxBytes: 1 });
    await a.append([anchor(1)]);
    await b.append([anchor(2)]);
    await a.append([anchor(3)]);
    expect(await readFile(path, 'utf8')).toBe(`${mark}${line(1)}`);
    expect(await readFile(`${path}.1`, 'utf8')).toBe(`${link('ledger.log')}${mark}${line(2)}`);
    expect(await readFile(`${path}.2`, 'utf8')).toBe(`${link('ledger.log.1')}${mark}${line(3)}`);
    expect(await positionsOf(path)).toEqual([1, 2, 3]);
  });

  test('two writers rolling one file at once neither lose nor repeat a record', async () => {
    const path = await fileIn();
    const sinks = [ledgerFile({ path, maxBytes: 1 }), ledgerFile({ path, maxBytes: 1 })];
    await Promise.all(
      Array.from({ length: 200 }, (_, n) => sinks[(n + 1) % 2]?.append([anchor(n + 1)])),
    );
    expect((await positionsOf(path)).sort((x, y) => x - y)).toEqual(
      Array.from({ length: 200 }, (_, n) => n + 1),
    );
    const names = await readdir(join(path, '..'));
    expect(names.filter((name) => name.endsWith('.tmp'))).toEqual([]);
    for (let n = 1; names.includes(`ledger.log.${n}`); n += 1) {
      const previous = n === 1 ? 'ledger.log' : `ledger.log.${n - 1}`;
      expect((await readFile(`${path}.${n}`, 'utf8')).startsWith(link(previous))).toBe(true);
    }
  });

  test('a record appended through a handle opened before a roll is still read', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    await sink.append([anchor(1)]);
    const old = await open(path, 'a');
    await sink.append([anchor(2)]);
    await old.write(`${mark}${line(3)}`);
    await old.close();
    expect((await positionsOf(path)).sort((x, y) => x - y)).toEqual([1, 2, 3]);
  });
});
