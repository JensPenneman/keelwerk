import { type FileHandle, open } from 'node:fs/promises';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { newestLedgerGeneration } from './newest-ledger-generation.ts';
import { parseLedgerLine } from './parse-ledger-line.ts';
import { previousLedgerFile } from './previous-ledger-file.ts';

const refuse = (message: string): KeelwerkError =>
  new KeelwerkError({ kind: 'internal', code: 'core.internal', message });

async function openFile(file: string): Promise<FileHandle | undefined> {
  try {
    return await open(file, 'r');
  } catch (error) {
    if (error instanceof Error && Reflect.get(error, 'code') === 'ENOENT') return undefined;
    throw error;
  }
}

async function* recordsIn(handle: FileHandle): AsyncGenerator<LedgerRecord, void, undefined> {
  try {
    for await (const line of handle.readLines({ encoding: 'utf8', start: 0 })) {
      const record = parseLedgerLine(line);
      if (record !== undefined) yield record;
    }
  } finally {
    await handle.close().catch(() => undefined);
  }
}

/**
 * Every record of the file at `path` that this release knows, then of each generation `<path>.<n>`
 * in order, in append order (section 15.1.8). A file that does not exist yet holds none. Refuses with
 * `core.internal` when a generation is missing, does not start with a link line naming the one
 * before it, or when `path` is missing while a generation exists: a reader must not judge from part
 * of the ledger. A generation published after the listing is not read.
 */
export async function* readLedger(path: string): AsyncGenerator<LedgerRecord, void, undefined> {
  const newest = await newestLedgerGeneration(path);
  for (let generation = 0; generation <= newest; generation += 1) {
    const file = generation === 0 ? path : `${path}.${generation}`;
    const handle = await openFile(file);
    if (handle === undefined) {
      if (generation === 0 && newest === 0) return;
      throw refuse(`The ledger file ${file} is missing, but a later generation of ${path} exists.`);
    }
    if (generation > 0) {
      const link = await previousLedgerFile(handle, path).catch(async (error: unknown) => {
        await handle.close().catch(() => undefined);
        throw error;
      });
      if (link?.sequence !== generation - 1) {
        await handle.close().catch(() => undefined);
        throw refuse(
          `The ledger file ${file} does not start with a link to generation ${generation - 1}.`,
        );
      }
    }
    yield* recordsIn(handle);
  }
}
