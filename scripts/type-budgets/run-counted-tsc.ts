import { runTsc } from './run-tsc.ts';

/**
 * Runs the repository's `tsc` for a count: `--extendedDiagnostics` with one checker, so a count
 * no longer depends on how the program's files fall to TypeScript 7's checkers.
 */
export function runCountedTsc(repo: string, args: readonly string[], cwd: string): string {
  return runTsc(repo, [...args, '--extendedDiagnostics', '--checkers', '1'], cwd);
}
