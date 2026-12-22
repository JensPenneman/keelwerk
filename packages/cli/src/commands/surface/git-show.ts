import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { usageFailure } from '../../context/usage-failure.ts';
import type { ReadBase } from './compare-with-base.ts';

const run = promisify(execFile);

/**
 * A reader of files as `ref` committed them, run in `root`; an unknown ref is a usage mistake. A path
 * is absent only when git lists the tree at it and finds no entry; any failure of git throws, so an
 * object the repository cannot read never passes for a missing file. Exit codes and the listing
 * decide, never git's messages, which follow the locale. Paths are relative to `root`.
 */
export async function gitShow(root: string, ref: string): Promise<ReadBase> {
  try {
    await run('git', ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd: root });
  } catch {
    throw usageFailure(`"${ref}" is not a commit of the repository at ${root}.`);
  }
  return async (path) => {
    const listed = await run('git', ['ls-tree', ref, '--', path], { cwd: root });
    if (listed.stdout === '') return undefined;
    const shown = await run('git', ['show', `${ref}:./${path}`], {
      cwd: root,
      maxBuffer: 64 * 1024 * 1024,
    });
    return shown.stdout;
  };
}
