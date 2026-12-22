import { randomUUID } from 'node:crypto';
import { link, open, stat, unlink } from 'node:fs/promises';
import { ledgerLinkLine } from './ledger-link-line.ts';
import { syncDirectory } from './sync-directory.ts';

/**
 * Publishes generation `generation` (from 1) of the ledger file at `path` unless it exists (S-88):
 * a temporary file with a unique name beside it gets the link line to the generation before and a
 * sync, then is linked to `<path>.<generation>`; a link that finds the name taken leaves that file
 * as it is (another writer published it). The temporary name is removed and the directory synced in
 * both cases. No name is ever replaced or removed.
 */
export async function publishLedgerGeneration(path: string, generation: number): Promise<void> {
  const target = `${path}.${generation}`;
  const exists = await stat(target).then(
    () => true,
    () => false,
  );
  if (!exists) {
    const temp = `${target}.${randomUUID()}.tmp`;
    try {
      const handle = await open(temp, 'wx');
      try {
        await handle.write(ledgerLinkLine(path, generation));
        await handle.sync();
      } finally {
        await handle.close();
      }
      await link(temp, target).catch((error: unknown) => {
        if (!(error instanceof Error && Reflect.get(error, 'code') === 'EEXIST')) throw error;
      });
    } finally {
      await unlink(temp).catch(() => undefined);
    }
  }
  await syncDirectory(path);
}
