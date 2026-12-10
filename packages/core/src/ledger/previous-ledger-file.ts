import type { FileHandle } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import type { LedgerLinkRecord } from './ledger-link-record.ts';

/**
 * The file the ledger file at `path` follows, read from the first line of `file` (the open active
 * file or one of its generations): `undefined` when that line is not a link line (not JSON, no line
 * feed in the first 1,024 bytes, or another `type`). A link line must name `<basename(path)>` (sequence
 * 0) or `<basename(path)>.<n>`, `n` a whole number from 1 without a leading zero; any other name
 * refuses with `core.internal`.
 */
export async function previousLedgerFile(
  file: FileHandle,
  path: string,
): Promise<{ readonly path: string; readonly sequence: number } | undefined> {
  const buffer = Buffer.alloc(1024);
  const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
  const end = buffer.subarray(0, bytesRead).indexOf(0x0a);
  if (end < 0) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(buffer.toString('utf8', 0, end));
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null || Reflect.get(value, 'type') !== 'link')
    return undefined;
  const previous: LedgerLinkRecord['previous'] | undefined = Reflect.get(value, 'previous');
  const base = basename(path);
  const rest = typeof previous === 'string' ? previous.slice(base.length + 1) : '';
  const number = Number(rest);
  const sequence =
    previous === base
      ? 0
      : typeof previous === 'string' &&
          previous.startsWith(`${base}.`) &&
          /^[1-9][0-9]*$/.test(rest) &&
          Number.isSafeInteger(number)
        ? number
        : undefined;
  if (typeof previous !== 'string' || sequence === undefined) {
    throw new KeelwerkError({
      kind: 'internal',
      code: 'core.internal',
      message: `The ledger file ${path} has a link line that names "${String(previous)}", not a generation of it.`,
    });
  }
  return { path: join(dirname(path), previous), sequence };
}
