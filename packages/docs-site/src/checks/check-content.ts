import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';

const urlScheme = /^[a-z][a-z\d+.-]*:/i;
const pictureFile = /\.(?:png|jpe?g|gif|svg|webp|avif)$/i;

/**
 * No TODO anywhere on a page (comments included), no "coming soon" in prose, no section without
 * content, no code fence that pulls in a file, no image the site would not bundle as a picture.
 * Rspress bundles every relative inline image (and HTML `<img src>`) as a module: a picture file
 * becomes a file of the site, any other target would be bundled as code or fail, a path with a
 * leading `/` is looked up in a `public` directory the site does not have, a URL is left alone (the
 * visitor's browser would load it from another origin), and a reference-style image is not bundled
 * at all.
 */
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
    for (const { kind, target, line } of outline.images) {
      const path = target.split(/[?#]/)[0] ?? '';
      if (kind === 'reference') {
        problems.push({
          file: page.path,
          line,
          message: 'write an image inline (![alt](path)): the site bundles only inline images',
        });
      } else if (urlScheme.test(path)) {
        problems.push({
          file: page.path,
          line,
          message:
            'an image names a file of this repository, not a URL: a visitor would load it from another origin',
        });
      } else if (path.startsWith('/')) {
        problems.push({
          file: page.path,
          line,
          message: 'an image path does not start with /: the site has no public directory',
        });
      } else if (!pictureFile.test(path)) {
        problems.push({
          file: page.path,
          line,
          message: 'an image names no picture file (.png, .jpg, .jpeg, .gif, .svg, .webp, .avif)',
        });
      }
    }
    for (const heading of outline.headings) {
      if (heading.empty) {
        problems.push({ file: page.path, line: heading.line, message: 'the section is empty' });
      }
    }
  }
  return problems;
}
