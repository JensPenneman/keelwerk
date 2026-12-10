import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { docsSections } from './docs-sections.ts';
import { pageTitle } from './page-title.ts';
import { routeOf } from './route-of.ts';
import type { SitePage, SiteSection } from './site-page.ts';
import { walkMarkdown } from './walk-markdown.ts';

interface Placement {
  readonly section: SiteSection;
  readonly packageDirectory?: string;
}

/** Where a Markdown file belongs on the site, or `undefined` when it is not a site page. */
function placementOf(path: string): Placement | undefined {
  if (!path.endsWith('.md')) {
    return undefined;
  }
  if (path === 'README.md') {
    return { section: 'overview' };
  }
  const parts = path.split('/');
  if (parts[0] === 'docs') {
    const section = docsSections.find((name) => name === parts[1]);
    return section !== undefined && parts.length > 2 ? { section } : undefined;
  }
  if (parts[0] === 'packages' && parts.length > 2) {
    const packageDirectory = parts[1] ?? '';
    if (parts.length === 3 && parts[2] === 'README.md') {
      return { section: 'packages', packageDirectory };
    }
    if (parts[2] === 'docs' && parts[3] === 'flows' && parts.length > 4) {
      return { section: 'flows', packageDirectory };
    }
  }
  if (
    parts[0] === 'examples' &&
    parts.length === 5 &&
    parts[2] === 'apps' &&
    parts[4] === 'README.md'
  ) {
    return { section: 'examples' };
  }
  return undefined;
}

/**
 * The pages of the site, sorted by path: the README of the root, `docs/<section>/**` for the sections
 * concepts, flows, reference, guides and roadmap, `packages/<directory>/README.md` and
 * `packages/<directory>/docs/flows/**` and the README of each example app, `examples/<example>/apps/<app>/README.md`. Nothing under `docs/internal` is a page.
 */
export function sitePages(root: string): readonly SitePage[] {
  const pages: SitePage[] = [];
  for (const path of walkMarkdown(root)) {
    const placement = placementOf(path);
    if (placement === undefined) {
      continue;
    }
    const title = pageTitle(readFileSync(join(root, path), 'utf8'), path);
    pages.push({
      path,
      section: placement.section,
      route: routeOf(path),
      title,
      ...(placement.packageDirectory === undefined
        ? {}
        : { packageDirectory: placement.packageDirectory }),
    });
  }
  return pages;
}
