import { expect, test } from 'vitest';
import { categoryStyles } from '../src/categories/category-styles.ts';
import { checkBuiltSite } from '../src/checks/check-built-site.ts';
import type { SitePage } from '../src/pages/site-page.ts';
import { tempRoot } from './support/temp-root.ts';

const pages: readonly SitePage[] = [
  { path: 'README.md', section: 'overview', route: '/', title: 'Home' },
  {
    path: 'docs/roadmap/README.md',
    section: 'roadmap',
    route: '/docs/roadmap/README',
    title: 'Roadmap',
  },
];

const roadmapHtml = [
  ...Object.keys(categoryStyles).map((id) => `data-lane="${id}"`),
  'data-filter="status"',
  'data-filter="category"',
].join(' ');

/** A build output that is complete and clean, plus the given extra files. */
function dist(extra: Readonly<Record<string, string>> = {}): string {
  return tempRoot({
    'index.html': '<html></html>',
    '404.html': '<html></html>',
    'docs/roadmap/README.html': roadmapHtml,
    'static/search_index.en.0a1b2c3d.json': '[{"title":"Roadmap"}]',
    'static/js/index.1a2b3c4d.js': '',
    'static/js/async/route-a1b2.0123456789.js': '',
    'static/js/a.js.LICENSE.txt': 'MIT',
    'static/css/styles.f1c3bdb178.css': '',
    'static/css/async/x.0a.css': '',
    'static/image/logo.1a2b3c4d.png': '',
    'static/svg/flow.1a2b3c4d.svg': '',
    ...extra,
  });
}

const messagesOf = (extra: Readonly<Record<string, string>>): readonly string[] =>
  checkBuiltSite(dist(extra), pages).map((problem) => problem.message);

test('a build of route pages, 404.html and the builder files passes', () => {
  expect(messagesOf({})).toEqual([]);
});

test('every other file is reported by name, Markdown, llms and source map files as such', () => {
  expect(messagesOf({ 'public/x.txt': 'x' })).toEqual([
    'public/x.txt is built, but the site publishes no file of this kind',
  ]);
  expect(messagesOf({ 'sitemap.xml': '<urlset/>' })).toEqual([
    'sitemap.xml is built, but the site publishes no file of this kind',
  ]);
  expect(messagesOf({ 'llms.txt': 'x' })).toEqual([
    'llms.txt is built, but the site publishes no llms file',
  ]);
  expect(messagesOf({ 'llms-full.txt': 'x' })).toEqual([
    'llms-full.txt is built, but the site publishes no llms file',
  ]);
  expect(messagesOf({ 'docs/a.md': 'x' })).toEqual([
    'docs/a.md is built, but the site publishes no Markdown file',
  ]);
  expect(messagesOf({ 'static/js/index.1a2b3c4d.js.map': '{}' })).toEqual([
    'static/js/index.1a2b3c4d.js.map is built, but the site publishes no source map',
  ]);
  expect(messagesOf({ 'docs/other.html': '<html></html>' })).toEqual([
    'docs/other.html is built, but the site publishes no file of this kind',
  ]);
});

test('a file of a public directory under static/ is not on the allow list', () => {
  const planted = [
    'static/anything.txt',
    'static/assets/a.bin',
    'static/media/a.mp4',
    'static/wasm/a.wasm',
    'static/image/a.txt',
    'static/svg/a.png',
    'static/js/a.json',
    'static/css/a.js',
    'static/search_index.en.json',
  ];
  const reported = messagesOf(Object.fromEntries(planted.map((file) => [file, 'x'])));
  expect([...reported].sort()).toEqual(
    planted.map((file) => `${file} is built, but the site publishes no file of this kind`).sort(),
  );
});

test("pictures in any letter case are the builder's own output", () => {
  expect(
    messagesOf({
      'static/image/c.1a2b3c4d.JPEG': '',
      'static/image/d.1a2b3c4d.Png': '',
      'static/svg/e.1a2b3c4d.SVG': '',
    }),
  ).toEqual([]);
});

test('a second search index is reported', () => {
  expect(messagesOf({ 'static/search_index.nl.0a1b2c3d.json': '[]' })).toEqual([
    'expected exactly one static/search_index.<language>.<hash>.json, found 2',
  ]);
});
