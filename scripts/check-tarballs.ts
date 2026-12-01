import { join } from 'node:path';
import type { ProcessRun } from './process-run.ts';
import type { ReleasePackage } from './release-package.ts';
import { binFiles, tarballProblems } from './tarball-problems.ts';

function lastLine(output: string): string {
  const lines = output.split('\n').filter((line) => line.trim() !== '');
  return lines.at(-1)?.trim() ?? 'no output';
}

/** What is wrong with the packed tarballs of `packages`, one text per problem; nothing when all are fit to stage. */
export async function checkTarballs(
  run: ProcessRun,
  tarballs: string,
  packages: readonly ReleasePackage[],
  version: string,
): Promise<string[]> {
  const problems: string[] = [];
  for (const entry of packages) {
    const file = join(tarballs, entry.tarball);
    const json = await run('tar', ['-xzOf', file, 'package/package.json']);
    const listing = await run('tar', ['-tzf', file]);
    if (json.code !== 0 || listing.code !== 0) {
      problems.push(
        `${entry.name}: cannot read ${entry.tarball}: ${lastLine(json.output + listing.output)}`,
      );
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(json.output);
    } catch {
      problems.push(`${entry.name}: package/package.json in ${entry.tarball} is not JSON`);
      continue;
    }
    const files = listing.output
      .split('\n')
      .filter((line) => line.startsWith('package/'))
      .map((line) => line.slice('package/'.length));
    const binHeads: Record<string, string> = {};
    for (const bin of binFiles(Object(parsed) as Record<string, unknown>)) {
      const head = files.includes(bin) ? await run('tar', ['-xzOf', file, `package/${bin}`]) : null;
      binHeads[bin] = head?.code === 0 ? (head.output.split('\n')[0] ?? '') : '';
    }
    problems.push(
      ...tarballProblems(parsed, files, {
        name: entry.name,
        version,
        directory: entry.directory,
        binHeads,
      }),
    );
  }
  return problems;
}
