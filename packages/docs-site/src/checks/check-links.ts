import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';
import type { MarkdownOutline } from '../pages/markdown-outline.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';

const roadmapFile = 'docs/roadmap/roadmap.json';
const scheme = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The `page` members of the roadmap data, each with the line it stands on; a file that is not readable JSON yields none. */
function roadmapPages(root: string): readonly { readonly target: string; readonly line: number }[] {
  const path = join(root, roadmapFile);
  if (!existsSync(path)) {
    return [];
  }
  const source = readFileSync(path, 'utf8');
  const found: { target: string; line: number }[] = [];
  source.split('\n').forEach((text, index) => {
    const target = /"page"\s*:\s*"([^"]*)"/.exec(text)?.[1];
    if (target !== undefined) {
      found.push({ target, line: index + 1 });
    }
  });
  return found;
}

/**
 * Every link of every page and every `page` of the roadmap data: a target with a scheme is skipped, a
 * relative target must exist, `#x` and `file.md#x` must name a heading of that page, and nothing may
 * point into `docs/internal`. Offline; it reads files only.
 */
export function checkLinks(root: string, pages: readonly SitePage[]): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const outlines = new Map<string, MarkdownOutline>();
  const outlineOf = (path: string): MarkdownOutline => {
    let outline = outlines.get(path);
    if (outline === undefined) {
      outline = markdownOutline(readFileSync(join(root, path), 'utf8'));
      outlines.set(path, outline);
    }
    return outline;
  };
  const verify = (file: string, base: string, line: number, target: string): void => {
    if (scheme.test(target) || target === '') {
      return;
    }
    const hashAt = target.indexOf('#');
    const locator = hashAt < 0 ? target : target.slice(0, hashAt);
    const anchor = hashAt < 0 ? undefined : decode(target.slice(hashAt + 1));
    const resolved =
      locator === ''
        ? file
        : posix.normalize(
            locator.startsWith('/')
              ? locator.slice(1)
              : posix.join(base, decode(locator.split('?')[0] ?? '')),
          );
    const report = (message: string): void => {
      problems.push({ file, line, message });
    };
    if (resolved.startsWith('..')) {
      report(`${target} points outside the repository`);
      return;
    }
    if (resolved === 'docs/internal' || resolved.startsWith('docs/internal/')) {
      report(`${target} points into docs/internal, which the site never shows`);
      return;
    }
    if (!existsSync(join(root, resolved))) {
      report(`${target} does not exist`);
      return;
    }
    if (
      anchor !== undefined &&
      anchor !== '' &&
      resolved.endsWith('.md') &&
      statSync(join(root, resolved)).isFile()
    ) {
      if (!outlineOf(resolved).headings.some((heading) => heading.slug === anchor)) {
        report(`${target} names no heading of ${resolved}`);
      }
    }
  };
  for (const page of pages) {
    for (const link of outlineOf(page.path).links) {
      verify(page.path, dirname(page.path), link.line, link.target);
    }
  }
  for (const entry of roadmapPages(root)) {
    verify(roadmapFile, 'docs/roadmap', entry.line, entry.target);
  }
  return problems;
}
