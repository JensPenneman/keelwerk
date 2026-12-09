import { sitePages } from './site-pages.ts';
import { walkMarkdown } from './walk-markdown.ts';

/**
 * Every Markdown file of the repository that is not a site page, plus the README of the root (the
 * site adds it at `/` itself): the files the page scan must leave out.
 */
export function excludedMarkdown(root: string): readonly string[] {
  const pages = new Set(sitePages(root).map((page) => page.path));
  return walkMarkdown(root).filter((path) => path === 'README.md' || !pages.has(path));
}
