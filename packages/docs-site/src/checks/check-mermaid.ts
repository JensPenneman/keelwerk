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
