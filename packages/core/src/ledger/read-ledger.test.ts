import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { newestLedgerGeneration } from './newest-ledger-generation.ts';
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

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

async function directoryIn(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'kw-ledger-'));
  directories.push(directory);
  return directory;
}

const link = (previous: string): string => `{"previous":"${previous}","type":"link"}\n`;
const line = (position: number): string => `${encodeLedgerRecord(anchor(position))}\n`;

async function read(path: string): Promise<LedgerRecord[]> {
  const found: LedgerRecord[] = [];
  for await (const record of readLedger(path)) found.push(record);
  return found;
}

describe('reading the generations of a ledger (section 15.1.8)', () => {
  test('reads the file and then each generation in order', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.1`, link('ledger.log') + line(2));
    await writeFile(`${path}.2`, link('ledger.log.1') + line(3));
    expect(await read(path)).toEqual([anchor(1), anchor(2), anchor(3)]);
  });

  test('a torn last line in a generation is skipped and the next generation is read', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.1`, `${link('ledger.log')}${line(2)}{"type":"anch`);
    await writeFile(`${path}.2`, link('ledger.log.1') + line(3));
    expect(await read(path)).toEqual([anchor(1), anchor(2), anchor(3)]);
  });

  test('a link line after the first line is skipped', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1) + link('ledger.log.1'));
    expect(await read(path)).toEqual([anchor(1)]);
  });

  test('a missing generation refuses', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.2`, link('ledger.log.1') + line(3));
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
  });

  test('a generation without the file refuses', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(`${path}.1`, link('ledger.log') + line(2));
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
  });

  test('a generation that does not link to the one before refuses', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.1`, line(2));
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
    await writeFile(`${path}.1`, link('ledger.log') + line(2));
    await writeFile(`${path}.2`, link('ledger.log') + line(3));
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
  });

  test.each(['../ledger.log.1', 'other.log.1', 'ledger.log.0', 'ledger.log.01', 'ledger.log.x'])(
    'a link to the name %s refuses',
    async (previous) => {
      const directory = await directoryIn();
      const path = join(directory, 'ledger.log');
      await writeFile(path, line(1));
      await writeFile(`${path}.1`, link(previous) + line(2));
      await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
    },
  );

  test('other names beside the file are ignored', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.1.x.tmp`, line(2));
    await writeFile(join(directory, 'other.log.3'), line(3));
    expect(await read(path)).toEqual([anchor(1)]);
  });

  test('a file that does not exist holds nothing', async () => {
    const directory = await directoryIn();
    expect(await read(join(directory, 'ledger.log'))).toEqual([]);
  });
});

describe('the newest generation', () => {
  test('is the highest whole number, compared as a number', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    for (const name of ['ledger.log', 'ledger.log.2', 'ledger.log.10', 'ledger.log.9'])
      await writeFile(join(directory, name), '');
    expect(await newestLedgerGeneration(path)).toBe(10);
  });

  test('is 0 when there is none or the directory does not exist', async () => {
    const directory = await directoryIn();
    expect(await newestLedgerGeneration(join(directory, 'ledger.log'))).toBe(0);
    expect(await newestLedgerGeneration(join(directory, 'gone', 'ledger.log'))).toBe(0);
  });
});
