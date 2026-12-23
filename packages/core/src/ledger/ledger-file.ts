import { constants } from 'node:fs';
import { type FileHandle, open } from 'node:fs/promises';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import type { LedgerSink } from '../kernel/ledger-sink.ts';
import { encodeLedgerRecord } from './encode-ledger-record.ts';
import { ledgerLinkLine } from './ledger-link-line.ts';
import { ledgerWriteLimit } from './ledger-write-limit.ts';
import { ledgerWriteMark } from './ledger-write-mark.ts';
import { newestLedgerGeneration } from './newest-ledger-generation.ts';
import { publishLedgerGeneration } from './publish-ledger-generation.ts';
import { readLedger } from './read-ledger.ts';
import { syncDirectory } from './sync-directory.ts';

const refuse = (message: string): KeelwerkError =>
  new KeelwerkError({ kind: 'internal', code: 'core.internal', message });

/** Splits lines (each ending in a line feed) into writes of the mark and whole lines, none over the limit. */
function chunksOf(lines: readonly string[]): Buffer[] {
  const start = `${ledgerWriteMark}\n`;
  const startBytes = Buffer.byteLength(start);
  const chunks: Buffer[] = [];
  let text = start;
  let size = startBytes;
  for (const line of lines) {
    const bytes = Buffer.byteLength(line);
    if (startBytes + bytes > ledgerWriteLimit) {
      throw refuse(
        `A ledger record of ${bytes} bytes does not fit in one write of ${ledgerWriteLimit}.`,
      );
    }
    if (size + bytes > ledgerWriteLimit) {
      chunks.push(Buffer.from(text));
      text = start;
      size = startBytes;
    }
    text += line;
    size += bytes;
  }
  chunks.push(Buffer.from(text));
  return chunks;
}

async function appendChunks(handle: FileHandle, chunks: readonly Buffer[]): Promise<void> {
  for (const chunk of chunks) {
    const { bytesWritten } = await handle.write(chunk);
    if (bytesWritten !== chunk.byteLength) {
      throw refuse(`The ledger file took ${bytesWritten} of ${chunk.byteLength} bytes.`);
    }
  }
  await handle.sync();
}

/** Where the file sink writes. */
export interface LedgerFileOptions {
  /**
   * The file, on a volume the placement's backups do not reach (section 14.7.6). Its directory must
   * exist, on a local file system: on a network file system the appends of two hosts can overwrite
   * each other.
   */
  readonly path: string;
  /**
   * A positive integer. Once the newest generation of the file holds this many bytes or more (its
   * link line not counted), the next batch goes to a new generation `<path>.<n>` whose first line
   * links to the one before (S-88). Generations are published with an exclusive link, so the
   * processes of a deployment may share one file on a local file system only, never on a network
   * file system. Left out, the file never rolls; left out after a roll, the sink appends to `path`
   * again, which a read takes before the generations. The generations are part of the ledger: never
   * delete, rotate or move one, and back up the folder whole. A read refuses a generation missing
   * below the newest but cannot see a missing newest one, and a release from before generations
   * reads only `path`, so it must not run against a rolled file.
   */
  readonly maxBytes?: number;
}

/**
 * The file sink of the ledger (sections 14.7.6 and 15.1.8): JSON lines, one canonical record per
 * line, only appended, synced to disk once per batch. Every write starts with the write mark, which
 * also ends a line cut off by a write that failed; a batch larger than one write is split at record
 * boundaries. A batch resolves after the sync. The file is opened with a single `a+` open; when it
 * is empty after that open it is treated as new and the directory is synced after the data. Appends of one sink run in order.
 */
export function ledgerFile(options: LedgerFileOptions): LedgerSink {
  const { path, maxBytes } = options;
  if (maxBytes !== undefined && !(Number.isSafeInteger(maxBytes) && maxBytes > 0)) {
    throw refuse(`The ledger file's maxBytes must be a positive integer, got ${maxBytes}.`);
  }
  let queue: Promise<unknown> = Promise.resolve();
  let refused = 0;
  let generation: number | undefined;
  const write = async (lines: readonly string[]): Promise<void> => {
    const chunks = chunksOf(lines);
    if (maxBytes !== undefined) generation ??= await newestLedgerGeneration(path);
    // Only a roll that ended in an append is kept: a refused roll is tried again from the old one.
    let current = generation;
    for (;;) {
      // One atomic open: a separate create-then-reopen would leave a window in which the file is
      // removed in between. An empty active file counts as new, so its directory entry is synced
      // too. A published generation is never created here: one that is gone refuses the append.
      const handle =
        current === undefined || current === 0
          ? await open(path, 'a+')
          : await open(`${path}.${current}`, constants.O_RDWR | constants.O_APPEND);
      let created = false;
      let full = false;
      try {
        const { size } = await handle.stat();
        created = size === 0 && !current;
        // A generation's link line does not count: a fresh generation takes the batch that rolled to it.
        const linkBytes = current ? Buffer.byteLength(ledgerLinkLine(path, current)) : 0;
        full = maxBytes !== undefined && size - linkBytes >= maxBytes;
        if (!full) await appendChunks(handle, chunks);
      } finally {
        await handle.close();
      }
      if (!full) {
        generation = current;
        if (created) await syncDirectory(path);
        return;
      }
      current = (current ?? 0) + 1;
      await publishLedgerGeneration(path, current);
    }
  };
  return {
    id: `file:${path}`,
    append: (records) => {
      if (records.length === 0) return Promise.resolve();
      const lines = records.map((record) => `${encodeLedgerRecord(record)}\n`);
      const done = queue.then(() => write(lines));
      queue = done.catch(() => undefined);
      return done.catch((error: unknown) => {
        refused += 1;
        throw error;
      });
    },
    refusedAppends: () => refused,
    read: () => readLedger(path),
  };
}
