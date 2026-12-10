import { join } from 'node:path';
import type { RspressPlugin } from '@rspress/core';
import type { SitePage } from '../pages/site-page.ts';

/**
 * Adds every site page to the site by name. The scan of the document directory is switched off
 * (`route.exclude` matches every file), because a glob cannot name the complement of the pages exactly:
 * every name that merely starts with a section word would slip through, and Rspress's own
 * exclusion of `_`-prefixed files would drop a page. Adding the pages also maps the README of the
 * root to `/`, where a scan would route it as `/README`.
 */
export function siteRoutesPlugin(root: string, pages: readonly SitePage[]): RspressPlugin {
  return {
    name: 'keelwerk-site-routes',
    addPages: () =>
      pages.map((page) => ({ routePath: page.route, filepath: join(root, page.path) })),
  };
}
