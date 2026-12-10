import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { type DefaultTreeAdapterMap, parse } from 'parse5';
import type { DocsProblem } from '../docs-problem.ts';

/** A scheme, `//` or `\\` in front of a host; a `data:` address holds its bytes and loads nothing. */
const otherOrigin = /^(?:[a-z][a-z\d+.-]*:|\/\/|\\\\)/i;
const dataAddress = /^data:/i;
/** `url(...)` and `@import` in CSS, in a style attribute or in a style element. */
const cssAddress = /url\(\s*(['"]?)([^'")]*)\1\s*\)|@import\s+(?:url\(\s*)?['"]?([^'")\s;]*)/gi;
/** The attributes that make the browser fetch a file, by element; an element may carry several. */
const loadingAttributes: Readonly<Record<string, readonly string[]>> = {
  script: ['src'],
  link: ['href'],
  img: ['src', 'srcset'],
  image: ['href', 'xlink:href'],
  use: ['href', 'xlink:href'],
  iframe: ['src'],
  frame: ['src'],
  source: ['src', 'srcset'],
  video: ['src', 'poster'],
  audio: ['src'],
  track: ['src'],
  embed: ['src'],
  object: ['data'],
  input: ['src'],
  base: ['href'],
  form: ['action'],
};
const styledFiles = /\.(?:html|css)$/;

function isOffSite(address: string): boolean {
  // The URL parser drops tabs and line breaks anywhere in an address and reads `/\` as `//`.
  const trimmed = address
    .replace(/[\t\n\r]/g, '')
    .trim()
    .replace(/^[/\\]{2}/, '//');
  return otherOrigin.test(trimmed) && !dataAddress.test(trimmed);
}

function cssLoads(css: string): readonly string[] {
  return [...css.matchAll(cssAddress)]
    .map((match) => match[2] ?? match[3] ?? '')
    .filter((address) => isOffSite(address));
}

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];

function isElement(node: Node): node is Element {
  return 'tagName' in node;
}

/** Every element of the page, templates' content aside, in document order; no recursion. */
function* elementsOf(root: Node): Generator<Element> {
  const pending: Node[] = [root];
  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (isElement(node)) {
      yield node;
    }
    if ('childNodes' in node) {
      pending.push(...node.childNodes.toReversed());
    }
  }
}

function attributeOf(element: Element, name: string): string | undefined {
  return element.attrs.find(
    (attribute) =>
      (attribute.prefix === undefined ? '' : `${attribute.prefix}:`) + attribute.name === name,
  )?.value;
}

/**
 * The page is read with parse5, the parser the browser's rules are written for, and not with a
 * DOM: a DOM window keeps every page it parsed alive, and over hundreds of pages that needs
 * gigabytes of heap, while this tree is freed page by page.
 */
function htmlLoads(html: string): readonly string[] {
  const found: string[] = [];
  for (const element of elementsOf(parse(html, { scriptingEnabled: false }))) {
    const tag = element.tagName;
    for (const name of loadingAttributes[tag] ?? []) {
      const value = attributeOf(element, name) ?? '';
      const addresses =
        name === 'srcset'
          ? value.split(',').map((part) => part.trim().split(/\s+/)[0] ?? '')
          : [value];
      for (const address of addresses.filter((address) => isOffSite(address))) {
        found.push(`<${tag} ${name}> names ${address}`);
      }
    }
    const content = attributeOf(element, 'content') ?? '';
    const refresh =
      /url\s*=\s*['"]?([^'"]*)/i.exec(content)?.[1] ??
      /^\s*[\d.]*\s*[;,]\s*(\S.*)$/.exec(content)?.[1];
    if (
      tag === 'meta' &&
      attributeOf(element, 'http-equiv')?.toLowerCase() === 'refresh' &&
      refresh !== undefined &&
      isOffSite(refresh)
    ) {
      found.push(`<meta http-equiv="refresh"> goes to ${refresh}`);
    }
    for (const address of cssLoads(attributeOf(element, 'style') ?? '')) {
      found.push(`a style attribute on <${tag}> names ${address}`);
    }
    if (tag === 'style') {
      const text = element.childNodes
        .map((child) => ('value' in child ? child.value : ''))
        .join('');
      for (const address of cssLoads(text)) {
        found.push(`a <style> element names ${address}`);
      }
    }
  }
  return found;
}

/**
 * What the build must not hold: a script, link, image, frame, media or object element, a CSS
 * `url()` or `@import` (in a style file, a style element or a style attribute) or a meta refresh
 * that names another origin. Script text is not read for addresses:
 * the browser check of the built image is the proof for what a script loads.
 */
export function checkOffSiteLoads(outDir: string): readonly DocsProblem[] {
  const problems: DocsProblem[] = [];
  const files = readdirSync(outDir, { recursive: true, withFileTypes: true }).filter(
    (entry) => entry.isFile() && styledFiles.test(entry.name),
  );
  for (const entry of files) {
    const path = join(entry.parentPath, entry.name);
    const file = relative(outDir, path);
    const text = readFileSync(path, 'utf8');
    const reasons = [
      ...(entry.name.endsWith('.html') ? htmlLoads(text) : []),
      ...(entry.name.endsWith('.css')
        ? cssLoads(text).map((a) => `a CSS url() or @import names ${a}`)
        : []),
    ];
    for (const reason of reasons) {
      problems.push({
        file,
        message: `${reason}: the site loads nothing from elsewhere`,
      });
    }
  }
  return problems;
}
