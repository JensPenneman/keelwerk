import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { UserConfig } from '@rspress/core';
import rspressPluginMermaid from 'rspress-plugin-mermaid';
import { siteNavigation } from '../pages/site-navigation.ts';
import { sitePages } from '../pages/site-pages.ts';
import { remarkSiteLinks } from './remark-site-links.ts';
import { roadmapPlugin } from './roadmap-plugin.ts';
import { siteRoutesPlugin } from './site-routes-plugin.ts';

const packageDirectory = fileURLToPath(new URL('../..', import.meta.url));

/** The GitHub address of the repository, from `repository.url` of this package's manifest. */
function repositoryUrl(): string {
  const manifest = JSON.parse(readFileSync(join(packageDirectory, 'package.json'), 'utf8')) as {
    readonly repository: { readonly url: string };
  };
  return manifest.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
}

/**
 * The whole site configuration, used by `rspress.config.ts` and by the test that builds a page: the
 * repository is the document root, only the site pages are added, links and diagrams follow the
 * rules of the checks, and nothing about the host is baked in.
 */
export function siteConfig(root: string, outDir: string): UserConfig {
  const pages = sitePages(root);
  const { nav, sidebar } = siteNavigation(pages);
  return {
    root,
    outDir,
    title: 'keelwerk',
    llms: false,
    sitemap: false,
    themeDir: join(packageDirectory, 'theme'),
    globalStyles: join(packageDirectory, 'theme', 'roadmap-timeline.css'),
    route: { extensions: ['.md', '.mdx'], exclude: ['**/*'] },
    markdown: {
      link: { checkDeadLinks: false, checkAnchors: true },
      remarkPlugins: [[remarkSiteLinks, { root, pages, repositoryUrl: repositoryUrl() }]],
    },
    plugins: [
      rspressPluginMermaid({ mermaidConfig: { securityLevel: 'antiscript' } }),
      siteRoutesPlugin(root, pages),
      roadmapPlugin(root),
    ],
    themeConfig: { nav: [...nav], sidebar },
  };
}
