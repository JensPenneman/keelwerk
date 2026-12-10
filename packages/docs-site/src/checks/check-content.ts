import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import type { DocsProblem } from '../docs-problem.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';
import { loadOffset } from './load-offset.ts';

const urlScheme = /^[a-z][a-z\d+.-]*:/i;
const pictureFile = /\.(?:png|jpe?g|gif|svg|webp|avif)$/i;
const commentNodes = 128;

/**
 * What the visitor's browser makes of the HTML after its parser has dropped the comments. The HTML
 * parser closes a comment at `-->` and `--!>` and reads `<!-->` and `<!--->` as complete empty
 * comments, so no regular expression finds the same comments: the text is parsed and the comment
 * nodes are cut out of the tree.
 */
function withoutComments(html: string): string {
  const fragment = JSDOM.fragment(html);
  const holder = fragment.ownerDocument.createElement('div');
  holder.append(fragment);
  const walker = holder.ownerDocument.createTreeWalker(holder, commentNodes);
  const comments: Node[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    comments.push(node);
  }
  for (const comment of comments) {
    comment.parentNode?.removeChild(comment);
  }
  return holder.innerHTML;
}

/**
 * No TODO anywhere on a page (comments included), no "coming soon" in prose, no section without
 * content, no code fence that pulls in a file, no image the site would not bundle as a picture and
 * no raw HTML that would load a file. Rspress bundles only inline Markdown images (`![alt](path)`):
 * a picture file becomes a file of the site, any other target would be bundled as code or fail, a
 * path with a leading `/` is looked up in a `public` directory the site does not have, a target
 * with a URL scheme is no file of this repository, and a reference-style image is not bundled at
 * all. A page has no front matter, because the builder turns its `head` list into real tags (a
 * stylesheet or a meta refresh from another origin). Raw HTML in a page is rendered as real
 * elements and bundles nothing, so it is refused when it would load a file (an `<img>` included);
 * the comments the HTML parser sees are not shown and are left alone.
 */
export function checkContent(root: string, pages: readonly SitePage[]): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  for (const page of pages) {
    const source = readFileSync(join(root, page.path), 'utf8');
    if (
      source
        .replace(/^\uFEFF/, '')
        .trimStart()
        .startsWith('---')
    ) {
      problems.push({
        file: page.path,
        line: 1,
        message:
          'a page has no front matter: the builder turns its head list into tags that load or redirect',
      });
    }
    const outline = markdownOutline(source);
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
          message: 'an image names a file of this repository, not a URL',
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
    for (const { value, line } of outline.html) {
      if (loadOffset(withoutComments(value)) !== undefined) {
        problems.push({
          file: page.path,
          line,
          message:
            'write an image as ![alt](path) and no HTML that loads a file: the site bundles no HTML image',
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
