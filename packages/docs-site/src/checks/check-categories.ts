import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { packageCategories } from '../categories/package-categories.ts';
import type { DocsProblem } from '../docs-problem.ts';

const mapFile = 'packages/docs-site/src/categories/package-categories.ts';

/** Every directory under `packages/` has exactly one category, and every category names a directory that exists. */
export function checkCategories(root: string): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const packagesDirectory = join(root, 'packages');
  const directories = existsSync(packagesDirectory)
    ? readdirSync(packagesDirectory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
        .map((entry) => entry.name)
        .sort()
    : [];
  for (const directory of directories) {
    if (!Object.hasOwn(packageCategories, directory)) {
      problems.push({ file: `packages/${directory}`, message: 'no category' });
    }
  }
  for (const directory of Object.keys(packageCategories)) {
    if (!directories.includes(directory)) {
      problems.push({ file: mapFile, message: `category names a missing package ${directory}` });
    }
  }
  return problems;
}
