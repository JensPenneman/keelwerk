import { type FileHandle, open } from 'node:fs/promises';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import type { LedgerRecord } from '../kernel/ledger-record.ts';
import { ledgerLineOf } from './ledger-line-of.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { newestLedgerGeneration } from './newest-ledger-generation.ts';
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

async function* recordsIn(
  handle: FileHandle,
  file: string,
): AsyncGenerator<LedgerRecord, void, undefined> {
  const refusal = (line: number): KeelwerkError =>
    refuse(
      `The ledger file ${file} holds a broken line (line ${line}) that is not the torn end of a write. Restore the file from its copy off the host or, when the line is the start of a record cut off by a write that failed, add a tab and ${ledgerWriteMark.trimStart()} at its end.`,
    );
  try {
    // The snapshot ends at the size taken now: bytes appended during the read are not judged.
    const { size } = await handle.stat();
    if (size === 0) return;
    const last = Buffer.alloc(1);
    await handle.read(last, 0, 1, size - 1);
    const endsWithLineFeed = last[0] === 0x0a;
    let marked = false;
    let pending: number | undefined;
    let line = 0;
    for await (const text of handle.readLines({ encoding: 'utf8', start: 0, end: size - 1 })) {
      line += 1;
      if (pending !== undefined) throw refusal(pending);
      const found = ledgerLineOf(text);
      if (found.kind === 'record') yield found.record;
      else if (found.kind === 'mark' || found.kind === 'torn') marked = true;
      // Before a file's first write mark a broken line is legacy: releases before WP-81 skipped it.
      else if (found.kind === 'broken' && marked) pending = line;
    }
    // Without a line feed at the end, the pending line is the torn last line of a crash.
    if (pending !== undefined && endsWithLineFeed) throw refusal(pending);
  } finally {
    await handle.close().catch(() => undefined);
  }
}

/**
 * Every record of the file at `path` that this release knows, then of each generation `<path>.<n>`
 * in order, in append order (section 15.1.8). A file that does not exist yet holds none. Refuses with
 * `core.internal` when a generation below the newest is missing, does not start with a link line
 * naming the one before it, or when `path` is missing while a generation exists. From a file's
 * first write mark on, a broken line that is not the torn end of a write refuses too, naming the
 * file and the line: a line cut off by a write that failed (the next write's mark ends it) and a
 * last line without a line feed are skipped. A generation published after the listing is not read,
 * and a missing newest generation cannot be seen: the listing is all a read knows of them.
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
    yield* recordsIn(handle, file);
  }
}
