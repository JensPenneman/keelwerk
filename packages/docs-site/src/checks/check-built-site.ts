import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { categoryStyles } from '../categories/category-styles.ts';
import type { DocsProblem } from '../docs-problem.ts';
import type { SitePage } from '../pages/site-page.ts';

const roadmapPage = 'docs/roadmap/README.md';
const searchIndex = /^search_index\.[\w-]+\.[0-9a-f]+\.json$/;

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

/**
 * What the build must have produced in `outDir`: one HTML file per page route, nothing of
 * `docs/internal`, exactly one search index that holds the roadmap page's title, and on the roadmap
 * page a lane for every category and both filters of the timeline.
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
  for (const file of files.filter((name) => name.includes('docs/internal'))) {
    problem(`${file} is built, but nothing under docs/internal belongs to the site`);
  }
  const indexes = files.filter(
    (name) => name.startsWith('static/') && searchIndex.test(name.slice('static/'.length)),
  );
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
