import { expect, test } from 'vitest';
import { checkLinks } from '../src/checks/check-links.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { tempRoot } from './support/temp-root.ts';

const problemsOf = (files: Record<string, string>): readonly string[] => {
  const root = tempRoot(files);
  return checkLinks(root, sitePages(root)).map(
    (problem) => `${problem.file}:${problem.line ?? '-'}: ${problem.message}`,
  );
};

test('the pages of the repository have no broken link', () => {
  expect(checkLinks(repositoryRoot, sitePages(repositoryRoot))).toEqual([]);
});

test('a broken relative link is reported', () => {
  expect(problemsOf({ 'README.md': '# Home\n\n[gone](missing.md)\n' })).toEqual([
    'README.md:3: missing.md does not exist',
  ]);
});

test('a broken heading anchor is reported', () => {
  expect(
    problemsOf({
      'README.md':
        '# Home\n\n[ok](other.md#real-one) [bad](other.md#nope) [self](#home) [badself](#nowhere)\n',
      'other.md': '# Other\n\n## Real one\n',
    }),
  ).toEqual([
    'README.md:3: other.md#nope names no heading of other.md',
    'README.md:3: #nowhere names no heading of README.md',
  ]);
});

test('a link into docs/internal is reported', () => {
  expect(
    problemsOf({
      'README.md': '# Home\n\n[spec](docs/internal/a.md)\n',
      'docs/internal/a.md': '# A\n',
    }),
  ).toEqual([
    'README.md:3: docs/internal/a.md points into docs/internal, which the site never shows',
  ]);
});

test('a Mermaid click target is checked like a link', () => {
  const problems = problemsOf({
    'README.md': '# Home\n\n```mermaid\nflowchart TD\n  A --> B\n  click A href "gone.md"\n```\n',
  });
  expect(problems).toEqual(['README.md:6: gone.md does not exist']);
});

test('links in code are ignored', () => {
  expect(
    problemsOf({
      'README.md':
        '# Home\n\n`[x](gone.md)`\n\n```md\n[y](gone.md)\n```\n\n[web](https://example.org/gone)\n',
    }),
  ).toEqual([]);
});

test('a page of the roadmap data is checked too', () => {
  expect(
    problemsOf({
      'README.md': '# Home\n',
      'docs/roadmap/roadmap.json': '{\n  "items": [{ "id": "a",\n "page": "../gone.md" }]\n}\n',
    }),
  ).toEqual(['docs/roadmap/roadmap.json:3: ../gone.md does not exist']);
});
