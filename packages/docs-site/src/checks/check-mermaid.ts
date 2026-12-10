import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import type { DocsProblem } from '../docs-problem.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';

/** The diagram types GitHub has drawn for years; a page that uses another type would be a code block there. */
const allowedTypes: readonly string[] = [
  'flowchart',
  'graph',
  'sequenceDiagram',
  'stateDiagram-v2',
  'classDiagram',
  'erDiagram',
  'gantt',
];

/** A whole click statement and nothing after it: Mermaid accepts `;` between statements, so a prefix test would hide a second one. */
const clickStatement =
  /^\s*click\s+\S+\s+(?:href\s+)?"[^"]*"(?:\s+"[^"]*")?(?:\s+_(?:self|blank|parent|top))?\s*$/;
const initDirective = /%%\{\s*init/i;
/** HTML elements the browser would load something for; the HTML parser also turns `<image>` into `<img>`. */
const loadingTag =
  /<\s*(?:img|image|picture|source|video|audio|iframe|object|embed|input|svg|link|style)\b/i;

/**
 * Why a line of a diagram is refused, or `undefined`. The site draws diagrams in the visitor's
 * browser with HTML labels allowed, so a URL, a backslash (the HTML parser reads `\\host` as a
 * host), `url(`, a tag that loads something or an init directive (its `themeCSS` can `@import` a URL)
 * would make the visitor's browser fetch from another origin. A click statement is a navigation: the
 * site rewrites its target and it loads nothing.
 */
function externalReference(line: string): string | undefined {
  if (clickStatement.test(line)) {
    return undefined;
  }
  if (initDirective.test(line)) {
    return 'a %%{init directive is not allowed: its theme CSS can load another origin';
  }
  if (
    line.includes('//') ||
    line.includes('\\') ||
    /url\s*\(/i.test(line) ||
    loadingTag.test(line)
  ) {
    return 'a diagram names no URL, no backslash, no url( and no tag that loads a file: the browser would load it from elsewhere';
  }
  return undefined;
}

function firstKeyword(code: string): string {
  const line = code.split('\n').find((text) => text.trim() !== '' && !text.trim().startsWith('%%'));
  return /^\s*(\S+)/.exec(line ?? '')?.[1] ?? '';
}

/**
 * Every Mermaid block starts with a diagram type GitHub draws and parses with Mermaid's own parser. The
 * parser needs a `window` and a `document` and nothing else, so a bare jsdom supplies them: no browser
 * is started and nothing is downloaded.
 */
export async function checkMermaid(
  root: string,
  pages: readonly SitePage[],
): Promise<readonly DocsProblem[]> {
  const problems: DocsProblem[] = [];
  const blocks = pages.flatMap((page) =>
    markdownOutline(readFileSync(join(root, page.path), 'utf8')).mermaid.map((block) => ({
      page,
      ...block,
    })),
  );
  if (blocks.length === 0) {
    return problems;
  }
  const dom = new JSDOM('');
  Object.assign(globalThis, { window: dom.window, document: dom.window.document });
  const { default: mermaid } = await import('mermaid');
  for (const { page, code, line } of blocks) {
    const keyword = firstKeyword(code);
    if (!allowedTypes.includes(keyword)) {
      problems.push({
        file: page.path,
        line,
        message: `the diagram type "${keyword}" is not one GitHub draws (allowed: ${allowedTypes.join(', ')})`,
      });
      continue;
    }
    const lines = code.split('\n');
    for (const [offset, codeLine] of lines.entries()) {
      const reason = externalReference(codeLine);
      if (reason !== undefined) {
        problems.push({ file: page.path, line: line + 1 + offset, message: reason });
      }
    }
    try {
      await mermaid.parse(code);
    } catch (error) {
      const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
      problems.push({
        file: page.path,
        line,
        message: `the Mermaid block does not parse: ${reason}`,
      });
    }
  }
  dom.window.close();
  return problems;
}
