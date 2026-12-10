// The second eye of the core layer guard (scripts/check-core-areas.ts): a plain scan of the raw text,
// line by line, that does not tokenize. The import finder (core-imports.ts) and this scan must agree on
// the relative imports of a file; where they do not, the guard is red and names file and line.
// Comment rule: comment text at the start of a line (a `//` line, a `/* ... */` span, the inside of a
// block comment) is skipped, so doc examples do not count; code after a closing `*/` is scanned. Text in a string, a template or a regular expression is not skipped: write it so it does not
// read as an import. Only relative specifiers are compared, and not those with a `${`
// (a computed import, which the finder refuses itself). The scan also refuses createRequire and
// triple-slash reference paths. The scan is line-based: an import split over several lines reads as a
// disagreement (red, never falsely green).
import { importsOf } from './core-imports.ts';

interface Hit {
  readonly specifier: string;
  readonly line: number;
}

interface Problem {
  readonly line: number;
  readonly message: string;
}

const referencePath = /^\s*\/\/\/\s*<reference\s+path\s*=/;
const importLike = [
  /\bimport\s*\(\s*['"`]([^'"`]*)['"`]/g,
  /\bimport\s*['"]([^'"]*)['"]/g,
  /\bfrom\s*['"]([^'"]*)['"]/g,
];

/** The code part of each line: leading comment text removed, block-comment state carried over. */
function codeOf(lines: readonly string[]): string[] {
  let inBlock = false;
  return lines.map((line) => {
    let rest = line;
    for (;;) {
      if (inBlock) {
        const end = rest.indexOf('*/');
        if (end < 0) return '';
        rest = rest.slice(end + 2);
        inBlock = false;
      }
      rest = rest.trimStart();
      if (rest.startsWith('//')) return '';
      if (!rest.startsWith('/*')) return rest;
      rest = rest.slice(2);
      inBlock = true;
    }
  });
}

/** The relative import-like text of a raw source text, with its line. */
function rawHits(code: readonly string[]): Hit[] {
  const hits: Hit[] = [];
  for (const [at, text] of code.entries()) {
    for (const pattern of importLike) {
      for (const match of text.matchAll(pattern)) {
        const specifier = match[1] ?? '';
        if (specifier.startsWith('.') && !specifier.includes('${'))
          hits.push({ specifier, line: at + 1 });
      }
    }
  }
  return hits;
}

const linesBySpecifier = (hits: readonly Hit[]): Map<string, number[]> => {
  const grouped = new Map<string, number[]>();
  for (const { specifier, line } of hits)
    grouped.set(specifier, [...(grouped.get(specifier) ?? []), line]);
  return grouped;
};

/** What the raw scan refuses, and every line where it and the finder do not give the same imports. */
export function rawScanProblems(text: string): Problem[] {
  const lines = text.split('\n');
  const code = codeOf(lines);
  const problems: Problem[] = [];
  for (const [at, line] of lines.entries()) {
    if (referencePath.test(line))
      problems.push({ line: at + 1, message: 'triple-slash reference path is not allowed' });
    else if (/\bcreateRequire\b/.test(code[at] ?? ''))
      problems.push({ line: at + 1, message: 'createRequire is not allowed' });
  }
  const seen = linesBySpecifier(rawHits(code));
  const found = linesBySpecifier(
    importsOf(text).imports.filter(({ specifier }) => specifier.startsWith('.')),
  );
  for (const specifier of new Set([...seen.keys(), ...found.keys()])) {
    const raw = seen.get(specifier) ?? [];
    const lexed = found.get(specifier) ?? [];
    if (raw.length === lexed.length) continue;
    const side = raw.length > lexed.length ? 'the raw scan' : 'the finder';
    const other = raw.length > lexed.length ? 'the finder' : 'the raw scan';
    for (const line of raw.length > lexed.length ? raw : lexed)
      problems.push({
        line,
        message: `${side} sees an import of ${specifier} that ${other} does not (${raw.length} against ${lexed.length}): the two scans disagree`,
      });
  }
  return problems;
}
