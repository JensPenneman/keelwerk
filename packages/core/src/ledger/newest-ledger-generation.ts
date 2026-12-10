import { readdir } from 'node:fs/promises';
import { basename, dirname } from 'node:path';

/**
 * The highest n of the names `<basename(path)>.<n>` beside `path` (n a whole number from 1, no
 * leading zero); 0 when there is none or the directory does not exist. Other names, such as a
 * `.tmp` leftover, are ignored.
 */
export async function newestLedgerGeneration(path: string): Promise<number> {
  let names: string[];
  try {
    names = await readdir(dirname(path));
  } catch (error) {
    if (error instanceof Error && Reflect.get(error, 'code') === 'ENOENT') return 0;
    throw error;
  }
  const prefix = `${basename(path)}.`;
  let newest = 0;
  for (const name of names) {
    const rest = name.slice(prefix.length);
    if (!name.startsWith(prefix) || !/^[1-9][0-9]*$/.test(rest)) continue;
    const number = Number(rest);
    if (Number.isSafeInteger(number) && number > newest) newest = number;
  }
  return newest;
}
