import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';

const oldPath =
  /docs\/(?:architecture|decisions|brief|roadmap\.md|overview|adr|research|api-sketch)/;

function isSkipped(path: string): boolean {
  return (
    path.startsWith('docs/internal/') || path === 'CHANGELOG.md' || path.split('/').includes('dist')
  );
}

/**
 * The lasting guard of the move into `docs/internal/`: no tracked file outside it (and outside the
 * changelog, which records history, and any `dist/`) may cite a specification path of the time before.
 */
export function checkOldPaths(root: string): readonly DocsProblem[] {
  let listing: string;
  try {
    listing = execFileSync('git', ['ls-files', '-z'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return [{ file: '.', message: `git ls-files failed: ${reason}` }];
  }
  const problems: DocsProblem[] = [];
  for (const path of listing.split('\0')) {
    if (path === '' || isSkipped(path)) {
      continue;
    }
    let content: Buffer;
    try {
      content = readFileSync(join(root, path));
    } catch {
      continue;
    }
    if (content.includes(0)) {
      continue;
    }
    content
      .toString('utf8')
      .split('\n')
      .forEach((text, index) => {
        const match = oldPath.exec(text)?.[0];
        if (match !== undefined) {
          problems.push({
            file: path,
            line: index + 1,
            message: `cites the old specification path ${match}; the specification lives under docs/internal/`,
          });
        }
      });
  }
  return problems;
}
