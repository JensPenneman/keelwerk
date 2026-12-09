import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { checkOldPaths } from '../src/checks/check-old-paths.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { tempRoot } from './support/temp-root.ts';

// The old paths are built from parts, so this file never cites one itself.
const oldPath = `docs/${'architecture'}.md`;
const citing = `# Title\n\nSee ${oldPath} for details.\n`;

test('the tracked files of the repository cite no old specification path', () => {
  expect(checkOldPaths(repositoryRoot)).toEqual([]);
});

test('an old path in a tracked file is reported with file and line; the same text under docs/internal, in CHANGELOG.md or under dist/ is not', () => {
  const root = tempRoot({
    'a.md': citing,
    'docs/internal/b.md': citing,
    'CHANGELOG.md': citing,
    'x/dist/c.md': citing,
    'd.bin': `\0${oldPath}`,
    'e.md': `ok\n${`docs/${'roadmap'}.md`} and docs/roadmap/README.md\n`,
  });
  execFileSync('git', ['init', '-q'], { cwd: root });
  execFileSync('git', ['add', '.'], { cwd: root });
  expect(checkOldPaths(root)).toEqual([
    {
      file: 'a.md',
      line: 3,
      message: `cites the old specification path docs/${'architecture'}; the specification lives under docs/internal/`,
    },
    {
      file: 'e.md',
      line: 2,
      message: `cites the old specification path docs/${'roadmap'}.md; the specification lives under docs/internal/`,
    },
  ]);
});

test('a root that is no repository is one problem', () => {
  const root = tempRoot({ 'a.md': citing });
  expect(checkOldPaths(root)).toEqual([
    expect.objectContaining({ message: expect.stringContaining('git ls-files failed') }),
  ]);
});
