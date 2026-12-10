import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';

/** No TODO anywhere on a page (comments included), no "coming soon" in prose, no section without content, no code fence that pulls in a file. */
export function checkContent(root: string, pages: readonly SitePage[]): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  for (const page of pages) {
    const outline = markdownOutline(readFileSync(join(root, page.path), 'utf8'));
    for (const { value, line } of outline.text) {
      if (/\bTODO\b/.test(value)) {
        problems.push({ file: page.path, line, message: 'the word TODO is not allowed on a page' });
      }
      if (!value.startsWith('<!--') && /coming soon/i.test(value)) {
        problems.push({ file: page.path, line, message: 'a page does not say "coming soon"' });
      }
    }
    for (const { line } of outline.fileFences) {
      problems.push({
        file: page.path,
        line,
        message:
          'a code fence does not name a file (file=): Rspress would copy that file into the page',
      });
    }
    for (const heading of outline.headings) {
      if (heading.empty) {
        problems.push({ file: page.path, line: heading.line, message: 'the section is empty' });
      }
    }
  }
  return problems;
}
