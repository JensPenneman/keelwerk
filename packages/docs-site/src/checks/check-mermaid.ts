import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import type { DocsProblem } from '../docs-problem.ts';
import { markdownOutline } from '../pages/markdown-outline.ts';
import type { SitePage } from '../pages/site-page.ts';
import { loadOffset } from './load-offset.ts';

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

/**
 * A whole click statement and nothing after it: Mermaid accepts `;` between statements, so a prefix
 * test would hide a second one.
 */
const clickStatement =
  /^\s*click\s+\S+\s+(?:href\s+)?"[^"]*"(?:\s+"[^"]*")?(?:\s+_(?:self|blank|parent|top))?\s*$/;
const initDirective = /%%\{\s*init/i;
/**
 * Shape data (`A@{ img: "...", h: 9 }`, also in the key form `? img`): Mermaid draws its `img` shape
 * as an image the browser loads while the diagram draws, unsanitized. The data can span lines and
 * hold a `}` inside a string, so no part of it is allowed.
 */
const shapeData = /@\{/;

const urlMessage =
  'a diagram names no URL, no backslash, no url(, no tag that loads a file and no tag with an attribute: the browser would load it from elsewhere';

/**
 * Where a diagram is refused and why. The site draws diagrams in the visitor's browser with HTML
 * labels allowed, so an init directive (its `themeCSS` can `@import` a URL), shape data or anything
 * `loadOffset` names would make the visitor's browser fetch from another origin. A click statement
 * is a navigation: the site rewrites its target (the first quoted string) and that loads nothing, so
 * only that string is set aside; its tooltip is drawn as HTML and is checked like any other text. A
 * quoted label can span lines, so the whole block is checked as one text as well as line by line;
 * each reason is reported at the line where its match starts.
 */
function externalReferences(
  code: string,
): readonly { readonly offset: number; readonly message: string }[] {
  const lines = code
    .split('\n')
    .map((line) => (clickStatement.test(line) ? line.replace(/"[^"]*"/, '""') : line));
  const found: { offset: number; message: string }[] = [];
  const text = lines.join('\n');
  const lineOf = (index: number): number => text.slice(0, index).split('\n').length - 1;
  const reported = (offset: number): boolean => found.some((entry) => entry.offset === offset);
  for (const [offset, text] of lines.entries()) {
    if (initDirective.test(text)) {
      found.push({
        offset,
        message: 'a %%{init directive is not allowed: its theme CSS can load another origin',
      });
    } else if (loadOffset(text) !== undefined) {
      found.push({ offset, message: urlMessage });
    }
  }
  const blockOffset = loadOffset(text);
  if (blockOffset !== undefined && !reported(lineOf(blockOffset))) {
    found.push({ offset: lineOf(blockOffset), message: urlMessage });
  }
  const shapeAt = text.search(shapeData);
  if (shapeAt >= 0 && !reported(lineOf(shapeAt))) {
    found.push({
      offset: lineOf(shapeAt),
      message:
        'a diagram has no shape data (@{ ... }): an img shape would load the picture while it draws',
    });
  }
  return found.sort((a, b) => a.offset - b.offset);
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
    for (const { offset, message } of externalReferences(code)) {
      problems.push({ file: page.path, line: line + 1 + offset, message });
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
