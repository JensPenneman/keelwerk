import { execFile } from 'node:child_process';
import type { ProcessRun } from './process-run.ts';

/** The real runner: `execFile` without a shell, output of both streams, the environment unchanged. */
export function execRun(env: Readonly<Record<string, string | undefined>>): ProcessRun {
  return (program, args) =>
    new Promise((resolve) => {
      execFile(
        program,
        [...args],
        { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
        (error, stdout, stderr) => {
          const code = error === null ? 0 : typeof error.code === 'number' ? error.code : 1;
          resolve({ code, output: `${stdout}${stderr}` });
        },
      );
    });
}
