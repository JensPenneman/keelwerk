import { appendFile, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerFile } from './ledger-file.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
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

const mark = `${ledgerWriteMark}\n`;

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

  test('a link to a foreign base of the same length refuses', async () => {
    const directory = await directoryIn();
    const path = join(directory, 'ledger.log');
    await writeFile(path, line(1));
    await writeFile(`${path}.1`, link('ledger.log') + line(2));
    await writeFile(`${path}.2`, link('ledgerXlog.1') + line(3));
    await expect(read(path)).rejects.toMatchObject({
      code: 'core.internal',
      message: expect.stringContaining('"ledgerXlog.1", not a generation'),
    });
  });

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

  test('an existing empty file holds nothing', async () => {
    const path = join(await directoryIn(), 'ledger.log');
    await writeFile(path, '');
    expect(await read(path)).toEqual([]);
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

describe('a broken line that is not the torn end of a write (WP-81)', () => {
  async function pathWith(content: string): Promise<string> {
    const path = join(await directoryIn(), 'ledger.log');
    await writeFile(path, content);
    return path;
  }

  test('a broken line inside a marked file refuses the read, naming the file and the line', async () => {
    const path = await pathWith(`${mark}${line(1)}garbage\n${mark}${line(2)}`);
    await expect(read(path)).rejects.toMatchObject({
      code: 'core.internal',
      message: expect.stringContaining(`${path} holds a broken line (line 3)`),
    });
  });

  test("a line cut off by a failed write and ended by the next write's mark is skipped", async () => {
    const path = await pathWith(`${mark}${line(1)}{"type":"anch${mark}${line(2)}`);
    expect(await read(path)).toEqual([anchor(1), anchor(2)]);
  });

  test("a legacy torn fragment ended by the file's first write mark turns the judging on", async () => {
    const path = await pathWith(`${line(1)}{"type":"anch${mark}garbage\n${mark}${line(2)}`);
    await expect(read(path)).rejects.toMatchObject({
      code: 'core.internal',
      message: expect.stringContaining('(line 3)'),
    });
  });

  test('a broken last line without a line feed is a torn end and is skipped', async () => {
    const path = await pathWith(`${mark}${line(1)}{"type":"anch`);
    expect(await read(path)).toEqual([anchor(1)]);
  });

  test('a broken last line with a line feed refuses', async () => {
    const path = await pathWith(`${mark}${line(1)}garbage\n`);
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
  });

  test('a known type with a member missing refuses in a marked file', async () => {
    const path = await pathWith(`${mark}{"type":"anchor"}\n`);
    await expect(read(path)).rejects.toMatchObject({ code: 'core.internal' });
  });

  test('an unknown type is skipped', async () => {
    const path = await pathWith(`${mark}{"type":"future"}\n${line(1)}`);
    expect(await read(path)).toEqual([anchor(1)]);
  });

  test("before a file's first write mark broken lines are skipped as releases before WP-81 did", async () => {
    const legacy = `${line(1)}garbage\n${line(2)}`;
    expect(await read(await pathWith(legacy))).toEqual([anchor(1), anchor(2)]);
    expect(await read(await pathWith(`${legacy}${mark}${line(3)}`))).toEqual([
      anchor(1),
      anchor(2),
      anchor(3),
    ]);
    await expect(
      read(await pathWith(`${legacy}${mark}${line(3)}junk\n${mark}${line(4)}`)),
    ).rejects.toMatchObject({
      code: 'core.internal',
    });
  });

  test('a broken line in a generation refuses', async () => {
    const path = await pathWith(`${mark}${line(1)}`);
    await writeFile(`${path}.1`, `${link('ledger.log')}${mark}garbage\n${mark}${line(2)}`);
    await expect(read(path)).rejects.toMatchObject({
      code: 'core.internal',
      message: expect.stringContaining(`${path}.1`),
    });
  });

  test('bytes appended after the read began are not judged', async () => {
    // Padding past one read chunk, so the appended bytes would be read without the snapshot.
    const path = await pathWith(`${mark}${line(1)}${'\n'.repeat(200_000)}${line(2)}`);
    const found: LedgerRecord[] = [];
    for await (const record of readLedger(path)) {
      // The first record is yielded after the snapshot was taken.
      if (found.length === 0) await appendFile(path, 'garbage\n');
      found.push(record);
    }
    expect(found).toEqual([anchor(1), anchor(2)]);
  });

  test('a torn fragment between two writes of the sink is skipped', async () => {
    const path = join(await directoryIn(), 'ledger.log');
    const sink = ledgerFile({ path });
    await sink.append([anchor(1)]);
    await appendFile(path, '{"type":"anch');
    await sink.append([anchor(2)]);
    expect(await read(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('a broken line refuses even when the last line is a torn end without a line feed', async () => {
    const path = await pathWith(`${mark}${line(1)}garbage\n${mark}${line(2)}{"type":"anch`);
    await expect(read(path)).rejects.toMatchObject({
      code: 'core.internal',
      message: expect.stringContaining('(line 3)'),
    });
  });
});

describe('what a read does not take for a generation or for a missing file', () => {
  test.each(['ledger.log.03', 'ledgerXlog.7', 'ledger.log.99999999999999999999'])(
    'the name %s beside generation 2 is no generation',
    async (stray) => {
      const directory = await directoryIn();
      for (const name of ['ledger.log', 'ledger.log.2', stray])
        await writeFile(join(directory, name), '');
      expect(await newestLedgerGeneration(join(directory, 'ledger.log'))).toBe(2);
    },
  );

  test('a file that cannot be opened for another reason than its absence rejects the read', async () => {
    const path = join(await directoryIn(), 'ledger.log');
    await symlink('ledger.log', path);
    await expect(read(path)).rejects.toMatchObject({ code: 'ELOOP' });
  });
});
