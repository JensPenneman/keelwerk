import { open } from 'node:fs/promises';
import { dirname } from 'node:path';

/** Syncs the directory of `path`, so a new or linked name in it survives a crash. */
export async function syncDirectory(path: string): Promise<void> {
  const directory = await open(dirname(path), 'r');
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}
