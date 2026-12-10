import GithubSlugger from 'github-slugger';
import type { Nodes, Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { toString as nodeText } from 'mdast-util-to-string';
import { gfm } from 'micromark-extension-gfm';

const clickLine = /^\s*click\s+\S+\s+(?:href\s+)?"([^"]+)"/;
const fileMeta = /(?:^|\s)file=/;
const htmlComment = /^<!--[\s\S]*-->$/;

function lineOf(node: Nodes): number {
  return node.position?.start.line ?? 0;
}

function isEmpty(siblings: readonly Nodes[], index: number, depth: number): boolean {
  for (const next of siblings.slice(index + 1)) {
    if (next.type === 'html' && htmlComment.test(next.value.trim())) {
      continue;
    }
    return next.type === 'heading' && next.depth <= depth;
  }
  return true;
}

/** What the checks need to know about one Markdown file. */
export interface MarkdownOutline {
  /**
   * Every heading with its GitHub anchor; `empty`: nothing but HTML comments up to the next heading
   * of the same or a lower level, or the end.
   */
  readonly headings: readonly {
    readonly slug: string;
    readonly depth: number;
    readonly line: number;
    readonly empty: boolean;
  }[];
  /**
   * Links, images, definitions and the click targets of Mermaid blocks (one entry per click line).
   */
  readonly links: readonly { readonly target: string; readonly line: number }[];
  /**
   * Every Markdown image: `inline` for `![alt](target)`, `reference` for `![alt][label]` (its
   * target is the one the definition names, not repeated here). HTML is listed in `html`.
   */
  readonly images: readonly {
    readonly kind: 'inline' | 'reference';
    readonly target: string;
    readonly line: number;
  }[];
  readonly mermaid: readonly { readonly code: string; readonly line: number }[];
  /**
   * Code blocks whose fence holds `file=`: Rspress fills such a block with the text of the named
   * file.
   */
  readonly fileFences: readonly { readonly line: number }[];
  /** Text and HTML nodes outside code, comments included. */
  readonly text: readonly { readonly value: string; readonly line: number }[];
  /** The raw HTML nodes (block or inline, in headings and table cells too), comments included. */
  readonly html: readonly { readonly value: string; readonly line: number }[];
}

/** Reads a Markdown file once: headings, links (code never yields one), Mermaid blocks and text. */
export function markdownOutline(source: string): MarkdownOutline {
  const tree: Root = fromMarkdown(source, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
  const slugger = new GithubSlugger();
  const headings: { slug: string; depth: number; line: number; empty: boolean }[] = [];
  const links: { target: string; line: number }[] = [];
  const images: { kind: 'inline' | 'reference'; target: string; line: number }[] = [];
  const mermaid: { code: string; line: number }[] = [];
  const fileFences: { line: number }[] = [];
  const text: { value: string; line: number }[] = [];
  const html: { value: string; line: number }[] = [];
  const visit = (node: Nodes, siblings: readonly Nodes[], index: number): void => {
    switch (node.type) {
      case 'heading':
        headings.push({
          slug: slugger.slug(nodeText(node)),
          depth: node.depth,
          line: lineOf(node),
          empty: isEmpty(siblings, index, node.depth),
        });
        break;
      case 'image':
        images.push({ kind: 'inline', target: node.url, line: lineOf(node) });
        links.push({ target: node.url, line: lineOf(node) });
        break;
      case 'imageReference':
        images.push({ kind: 'reference', target: '', line: lineOf(node) });
        break;
      case 'link':
      case 'definition':
        links.push({ target: node.url, line: lineOf(node) });
        break;
      case 'code':
        if (fileMeta.test(node.meta ?? '')) {
          fileFences.push({ line: lineOf(node) });
        }
        if (node.lang === 'mermaid') {
          const line = lineOf(node);
          mermaid.push({ code: node.value, line });
          node.value.split('\n').forEach((codeLine, offset) => {
            const target = clickLine.exec(codeLine)?.[1];
            if (target !== undefined) {
              links.push({ target, line: line + 1 + offset });
            }
          });
        }
        break;
      case 'text':
      case 'html':
        if (node.type === 'html') {
          html.push({ value: node.value, line: lineOf(node) });
        }
        text.push({ value: node.value, line: lineOf(node) });
        break;
      default:
        break;
    }
    if ('children' in node) {
      const children = node.children as readonly Nodes[];
      children.forEach((child, position) => {
        visit(child, children, position);
      });
    }
  };
  tree.children.forEach((child, position) => {
    visit(child, tree.children, position);
  });
  return { headings, links, images, mermaid, fileFences, text, html };
}
