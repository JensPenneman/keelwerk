import { appendFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerFile } from './ledger-file.ts';
import { ledgerWriteLimit } from './ledger-write-limit.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { parseLedgerLine } from './parse-ledger-line.ts';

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
const exists = (path: string): Promise<boolean> =>
  stat(path).then(
    () => true,
    () => false,
  );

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

async function recordsOf(path: string): Promise<LedgerRecord[]> {
  const found: LedgerRecord[] = [];
  for await (const record of ledgerFile({ path }).read()) found.push(record);
  return found;
}

describe('the ledger record format (F-12, S-34)', () => {
  test('golden: an anchor is one line of RFC 8785 canonical JSON', () => {
    expect(encodeLedgerRecord(anchor(7))).toBe(
      '{"hash":"abababababababababababababababababababababababababababababababab","position":"7","recordedAt":"2026-11-05T10:00:00Z","scopeId":"0192f3a0-0000-7000-8000-000000000001","stream":{"id":"0192f3a0-0000-7000-8000-0000000000b1","type":"library.book"},"type":"anchor","writer":{"build":"cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd","process":"0192f3a0-0000-7000-8000-0000000000c1"}}',
    );
  });

  test('a line parses back to the record; unknown types and unusable lines are skipped', () => {
    expect(parseLedgerLine(encodeLedgerRecord(anchor(7)))).toEqual(anchor(7));
    expect(parseLedgerLine('{"type":"erasure","scopeId":"x"}')).toBeUndefined();
    expect(parseLedgerLine('{"type":"anchor","scopeId":"x"}')).toBeUndefined();
    expect(parseLedgerLine('{"type":"anchor","scopeId":"x","position":"-1"}')).toBeUndefined();
    expect(parseLedgerLine('{"type":"anch')).toBeUndefined();
    expect(parseLedgerLine('[1]')).toBeUndefined();
  });
});

describe('the file sink', () => {
  test('a file that does not exist holds no records', async () => {
    expect(await recordsOf(await fileIn())).toEqual([]);
  });

  test('appends batches in order, one line per record, and never rewrites', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    await sink.append([anchor(1), anchor(2)]);
    await sink.append([]);
    await sink.append([anchor(3)]);
    expect(
      (await recordsOf(path)).map((record) => (record.type === 'anchor' ? record.position : '')),
    ).toEqual(['1', '2', '3']);
    const text = await readFile(path, 'utf8');
    expect(text).toBe(`${mark}${line(1)}${line(2)}${mark}${line(3)}`);
  });

  test('concurrent appends of one sink do not interleave', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    await Promise.all([1, 2, 3, 4, 5].map((n) => sink.append([anchor(n), anchor(n + 10)])));
    const positions = (await recordsOf(path)).map((record) =>
      record.type === 'anchor' ? Number(record.position) : 0,
    );
    expect(positions).toEqual([1, 11, 2, 12, 3, 13, 4, 14, 5, 15]);
  });

  test('records of a type this release does not know are skipped', async () => {
    const path = await fileIn();
    await writeFile(path, `{"type":"erasure","scopeId":"x"}\n${encodeLedgerRecord(anchor(1))}\n`);
    expect(await recordsOf(path)).toEqual([anchor(1)]);
  });

  test('a torn last line is skipped and the next batch starts on a line of its own', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    await sink.append([anchor(1)]);
    await appendFile(path, '{"type":"anchor","scopeId":"0192');
    expect(await recordsOf(path)).toEqual([anchor(1)]);
    await sink.append([anchor(2)]);
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('every write starts with the write mark', async () => {
    const path = await fileIn();
    await ledgerFile({ path }).append([anchor(1)]);
    expect(await readFile(path, 'utf8')).toBe(`${mark}${line(1)}`);
  });

  test('an append to an existing empty file works', async () => {
    const path = await fileIn();
    await writeFile(path, '');
    await ledgerFile({ path }).append([anchor(1)]);
    expect(await readFile(path, 'utf8')).toBe(`${mark}${line(1)}`);
  });

  test("a line cut off by a failed write is ended by the next write's mark", async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    await sink.append([anchor(1)]);
    await appendFile(path, '{"type":"anch');
    await sink.append([anchor(2)]);
    expect(await readFile(path, 'utf8')).toBe(`${mark}${line(1)}{"type":"anch${mark}${line(2)}`);
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('a batch larger than one write is split at record boundaries', async () => {
    const path = await fileIn();
    const batch = Array.from({ length: 1500 }, (_, n) => anchor(n + 1));
    await ledgerFile({ path }).append(batch);
    const text = await readFile(path, 'utf8');
    const parts = text.split(ledgerWriteMark).slice(1);
    expect(parts).toHaveLength(2);
    for (const part of parts) {
      expect(Buffer.byteLength(ledgerWriteMark + part)).toBeLessThanOrEqual(ledgerWriteLimit);
      expect(part.endsWith('\n')).toBe(true);
    }
    expect(await recordsOf(path)).toEqual(batch);
  });

  test('a record larger than one write refuses the append', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    const big = { ...anchor(1), scopeId: 'x'.repeat(600_000) } as LedgerRecord;
    await expect(sink.append([big])).rejects.toMatchObject({ code: 'core.internal' });
    expect(sink.refusedAppends?.()).toBe(1);
    expect(await exists(path)).toBe(false);
  });

  test('a missing directory is an error, not a silent no-op', async () => {
    const path = join(await fileIn(), 'nowhere', 'ledger.log');
    await expect(ledgerFile({ path }).append([anchor(1)])).rejects.toThrow();
  });

  test('counts the appends it refused', async () => {
    const path = join(await fileIn(), 'nowhere', 'ledger.log');
    const sink = ledgerFile({ path });
    expect(sink.refusedAppends?.()).toBe(0);
    await sink.append([anchor(1)]).catch(() => undefined);
    await sink.append([anchor(2)]).catch(() => undefined);
    expect(sink.refusedAppends?.()).toBe(2);
  });
});

describe('generations (S-88)', () => {
  const link = (previous: string): string => `{"previous":"${previous}","type":"link"}\n`;

  test('without maxBytes the file never rolls', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path });
    for (let n = 1; n <= 5; n += 1) await sink.append([anchor(n)]);
    expect(await exists(`${path}.1`)).toBe(false);
  });

  test('a maxBytes that is not a positive integer is refused at construction', async () => {
    const path = await fileIn();
    for (const maxBytes of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
      expect(() => ledgerFile({ path, maxBytes })).toThrow(/maxBytes/);
  });

  test('a file at its size limit gets a new generation that starts with a link line', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    await sink.append([anchor(1)]);
    await sink.append([anchor(2)]);
    expect(await readFile(path, 'utf8')).toBe(`${mark}${line(1)}`);
    expect(await readFile(`${path}.1`, 'utf8')).toBe(`${link('ledger.log')}${mark}${line(2)}`);
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('concurrent appends across generations neither interleave, lose nor repeat a record', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    await Promise.all(Array.from({ length: 20 }, (_, n) => sink.append([anchor(n + 1)])));
    expect(
      (await recordsOf(path)).map((record) => (record.type === 'anchor' ? record.position : '')),
    ).toEqual(Array.from({ length: 20 }, (_, n) => String(n + 1)));
    expect(await exists(`${path}.19`)).toBe(true);
    expect(await exists(`${path}.20`)).toBe(false);
    expect((await readFile(`${path}.1`, 'utf8')).startsWith(link('ledger.log'))).toBe(true);
    for (let n = 2; n <= 19; n += 1)
      expect((await readFile(`${path}.${n}`, 'utf8')).startsWith(link(`ledger.log.${n - 1}`))).toBe(
        true,
      );
  });

  test('a torn last line stays at the end of the file it was in', async () => {
    const path = await fileIn();
    await ledgerFile({ path }).append([anchor(1)]);
    await appendFile(path, '{"type":"anch');
    await ledgerFile({ path, maxBytes: 1 }).append([anchor(2)]);
    expect((await readFile(path, 'utf8')).endsWith('{"type":"anch')).toBe(true);
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('a temporary file left by a crash before its link is ignored and the generation is published', async () => {
    const path = await fileIn();
    await ledgerFile({ path }).append([anchor(1)]);
    await writeFile(`${path}.1.leftover.tmp`, 'leftover');
    await ledgerFile({ path, maxBytes: 1 }).append([anchor(2)]);
    expect(await readFile(`${path}.1`, 'utf8')).toBe(`${link('ledger.log')}${mark}${line(2)}`);
    expect(await readFile(`${path}.1.leftover.tmp`, 'utf8')).toBe('leftover');
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(2)]);
  });

  test('refusedAppends keeps counting across a roll, and the sink keeps its id', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    await sink.append([anchor(1)]);
    await mkdir(`${path}.1`);
    await expect(sink.append([anchor(2)])).rejects.toThrow();
    expect(sink.refusedAppends?.()).toBe(1);
    await rm(`${path}.1`, { recursive: true });
    await sink.append([anchor(3)]);
    expect(sink.refusedAppends?.()).toBe(1);
    expect(sink.id).toBe(`file:${path}`);
    await mkdir(`${path}.2`);
    await expect(sink.append([anchor(4)])).rejects.toThrow();
    expect(sink.refusedAppends?.()).toBe(2);
    await rm(`${path}.2`, { recursive: true });
    expect(await recordsOf(path)).toEqual([anchor(1), anchor(3)]);
  });

  test('a published generation that is gone refuses the append and is not made again', async () => {
    const path = await fileIn();
    const sink = ledgerFile({ path, maxBytes: 1 });
    await sink.append([anchor(1)]);
    await sink.append([anchor(2)]);
    await rm(`${path}.1`);
    await expect(sink.append([anchor(3)])).rejects.toMatchObject({ code: 'ENOENT' });
    expect(sink.refusedAppends?.()).toBe(1);
    expect(await exists(`${path}.1`)).toBe(false);
  });
});
