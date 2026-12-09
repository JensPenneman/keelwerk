import { expect, test } from 'vitest';
import { excludedMarkdown } from '../src/pages/excluded-markdown.ts';
import { routeOf } from '../src/pages/route-of.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { tempRoot } from './support/temp-root.ts';

const files = {
  'README.md': '# Home\n',
  'CONTRIBUTING.md': '# Contributing\n',
  'docs/concepts/a.md': '# Concept A\n',
  'docs/guides/g.md': 'no heading here\n',
  'docs/flows/README.md': '# All flows\n',
  'docs/internal/x.md': '# Internal\n',
  'docs/other/y.md': '# Other\n',
  'packages/core/README.md': '# core\n',
  'packages/core/LICENSE.md': '# Licence\n',
  'packages/core/docs/flows/f.md': '# A flow\n',
  'packages/core/docs/notes.md': '# Notes\n',
  'node_modules/dep/README.md': '# dep\n',
  '.hidden/z.md': '# hidden\n',
};

test('the site pages are the README, the docs sections, the package pages and the flows, never docs/internal', () => {
  const root = tempRoot(files);
  expect(sitePages(root).map((page) => [page.path, page.section, page.title])).toEqual([
    ['README.md', 'overview', 'Home'],
    ['docs/concepts/a.md', 'concepts', 'Concept A'],
    ['docs/flows/README.md', 'flows', 'All flows'],
    ['docs/guides/g.md', 'guides', 'g'],
    ['packages/core/README.md', 'packages', 'core'],
    ['packages/core/docs/flows/f.md', 'flows', 'A flow'],
  ]);
  expect(excludedMarkdown(root)).toEqual([
    'CONTRIBUTING.md',
    'README.md',
    'docs/internal/x.md',
    'docs/other/y.md',
    'packages/core/LICENSE.md',
    'packages/core/docs/notes.md',
  ]);
});

test('a page under docs/flows is a flows page and keeps its path as route', () => {
  const page = sitePages(tempRoot(files)).find((found) => found.path === 'docs/flows/README.md');
  expect(page).toMatchObject({ section: 'flows', route: '/docs/flows/README' });
  expect(page?.packageDirectory).toBeUndefined();
  const flow = sitePages(tempRoot(files)).find((found) => found.path.endsWith('f.md'));
  expect(flow).toMatchObject({ packageDirectory: 'core', route: '/packages/core/docs/flows/f' });
});

test('routes: README to /, a package README keeps its path, a trailing index folds', () => {
  expect(routeOf('README.md')).toBe('/');
  expect(routeOf('packages/core/README.md')).toBe('/packages/core/README');
  expect(routeOf('docs/guides/index.md')).toBe('/docs/guides/');
});
