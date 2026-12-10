import { spawnSync } from 'node:child_process';
import { constants } from 'node:os';
import process from 'node:process';
import { heapLimitMegabytes } from '../build-limit.ts';

/**
 * Runs `node <arguments>` with the heap limit of `build-limit.ts` in place of the host's own
 * default, which depends on the host's memory. A process that runs out of memory fails the build:
 * its exit code is passed on, and a process that a signal ended gives the code of a shell.
 */
function main(args: readonly string[]): number {
  const { status, signal } = spawnSync(
    process.execPath,
    [`--max-old-space-size=${heapLimitMegabytes}`, ...args],
    { stdio: 'inherit' },
  );
  if (status === null) {
    // The code a shell reports for a process the signal ended: 128 plus the signal's number, so an
    // out-of-memory abort is 134 and a signal never looks like an ordinary failure (code 1).
    process.stderr.write(`stopped by ${signal ?? 'a signal'}: node ${args.join(' ')}\n`);
    return 128 + (constants.signals[signal ?? 'SIGTERM'] ?? 0);
  }
  return status;
}

// The binary's entry point: running it is the point of this file.
// biome-ignore lint/plugin: the bin file runs `main` when it is executed
process.exitCode = main(process.argv.slice(2));
