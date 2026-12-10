import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { JSDOM } from 'jsdom';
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

function htmlLoads(html: string): readonly string[] {
  const { document } = new JSDOM(html).window;
  const found: string[] = [];
  for (const element of document.querySelectorAll('*')) {
    const tag = element.localName;
    for (const name of loadingAttributes[tag] ?? []) {
      const value = element.getAttribute(name) ?? '';
      const addresses =
        name === 'srcset'
          ? value.split(',').map((part) => part.trim().split(/\s+/)[0] ?? '')
          : [value];
      for (const address of addresses.filter((address) => isOffSite(address))) {
        found.push(`<${tag} ${name}> names ${address}`);
      }
    }
    const content = element.getAttribute('content') ?? '';
    const refresh =
      /url\s*=\s*['"]?([^'"]*)/i.exec(content)?.[1] ??
      /^\s*[\d.]*\s*[;,]\s*(\S.*)$/.exec(content)?.[1];
    if (
      tag === 'meta' &&
      element.getAttribute('http-equiv')?.toLowerCase() === 'refresh' &&
      refresh !== undefined &&
      isOffSite(refresh)
    ) {
      found.push(`<meta http-equiv="refresh"> goes to ${refresh}`);
    }
    for (const address of cssLoads(element.getAttribute('style') ?? '')) {
      found.push(`a style attribute on <${tag}> names ${address}`);
    }
    if (tag === 'style') {
      for (const address of cssLoads(element.textContent ?? '')) {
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
