import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { categoryStyles } from '../categories/category-styles.ts';
import type { DocsProblem } from '../docs-problem.ts';
import type { SitePage } from '../pages/site-page.ts';

const roadmapPage = 'docs/roadmap/README.md';
const searchIndex = /^static\/search_index\.[\w-]+\.[0-9a-f]+\.json$/;
/**
 * The folders and names of the builder's own output; nothing else under `static/` is published.
 * The builder matches picture extensions in any letter case and keeps that case in the name.
 */
const builderFiles: readonly RegExp[] = [
  searchIndex,
  /^static\/js\/(?:async\/)?[\w.-]+\.js(?:\.LICENSE\.txt)?$/,
  /^static\/css\/(?:async\/)?[\w.-]+\.css$/,
  /^static\/image\/[\w.-]+\.(?:png|jpe?g|gif|webp|avif)$/i,
  /^static\/svg\/[\w.-]+\.svg$/i,
];

function filesUnder(directory: string): readonly string[] {
  if (!existsSync(directory)) {
    return [];
  }
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath, entry.name)).split('\\').join('/'));
}

/** The built file of a route: `/` is `index.html`, `/a/b` is `a/b.html`, `/a/` is `a/index.html`. */
function builtFileOf(route: string): string {
  if (route === '/') {
    return 'index.html';
  }
  return route.endsWith('/') ? `${route.slice(1)}index.html` : `${route.slice(1)}.html`;
}

/** What a file that is not published is, for the message. */
function kindOf(file: string): string {
  if (/\.mdx?$/.test(file)) {
    return 'Markdown file';
  }
  if (/(?:^|\/)llms[^/]*\.txt$/.test(file)) {
    return 'llms file';
  }
  if (file.endsWith('.map')) {
    return 'source map';
  }
  return 'file of this kind';
}

/**
 * What the build must have produced in `outDir`: one HTML file per page route, exactly one search
 * index that holds the roadmap page's title, and on the roadmap page a lane for every category and
 * both filters of the timeline. Every file must be on an allow list (the page routes' HTML,
 * `index.html`, `404.html`, `sitemap.xml` and the builder's scripts, styles, pictures and search
 * index under `static/`): anything else, such as a Markdown copy, an `llms` file, a source map or a
 * file of a `public` directory, is reported by name.
 */
export function checkBuiltSite(outDir: string, pages: readonly SitePage[]): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const problem = (message: string): void => {
    problems.push({ file: outDir, message });
  };
  const files = filesUnder(outDir);
  if (files.length === 0) {
    problem('the build output is missing or empty');
    return problems;
  }
  if (!files.includes('index.html')) {
    problem('index.html is missing');
  }
  for (const page of pages) {
    const built = builtFileOf(page.route);
    if (!files.includes(built)) {
      problem(`${built} is missing (the page ${page.path})`);
    }
  }
  const allowed = new Set([
    'index.html',
    '404.html',
    'sitemap.xml',
    ...pages.map((page) => builtFileOf(page.route)),
  ]);
  for (const file of files) {
    if (!allowed.has(file) && !builderFiles.some((pattern) => pattern.test(file))) {
      problem(`${file} is built, but the site publishes no ${kindOf(file)}`);
    }
  }
  const indexes = files.filter((name) => searchIndex.test(name));
  const title = pages.find((page) => page.path === roadmapPage)?.title;
  if (indexes.length !== 1) {
    problem(
      `expected exactly one static/search_index.<language>.<hash>.json, found ${indexes.length}`,
    );
  } else if (
    title !== undefined &&
    !readFileSync(join(outDir, indexes[0] ?? ''), 'utf8').includes(title)
  ) {
    problem(`the search index does not hold the title "${title}" of the roadmap page`);
  }
  const roadmapHtml = builtFileOf(
    pages.find((page) => page.path === roadmapPage)?.route ?? '/docs/roadmap/README',
  );
  if (files.includes(roadmapHtml)) {
    const html = readFileSync(join(outDir, roadmapHtml), 'utf8');
    const markers = [
      ...Object.keys(categoryStyles).map((id) => `data-lane="${id}"`),
      'data-filter="status"',
      'data-filter="category"',
    ];
    for (const marker of markers) {
      if (!html.includes(marker)) {
        problem(`${roadmapHtml} does not hold ${marker}`);
      }
    }
  }
  return problems;
}
