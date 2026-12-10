import { readdir, readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';

/** The folder of packages/core/src that holds the root files; the baseline names it `(root)`. */
const rootArea = '(root)';
const skippedDirectories = new Set(['node_modules', 'dist']);
const relativeSpecifier = /\b(?:from|import)\s*\(?\s*(['"])(\.[^'"]*)\1/g;

/** The area of a path relative to packages/core/src: its first folder, or the root for a root file. */
function areaOf(path: string): string {
  const segments = posix.normalize(path).split('/');
  return segments.length > 1 ? (segments[0] ?? rootArea) : rootArea;
}

async function runtimeFilesUnder(directory: string, relative = ''): Promise<readonly string[]> {
  const found: string[] = [];
  for (const entry of await readdir(join(directory, relative), { withFileTypes: true })) {
    if (skippedDirectories.has(entry.name)) continue;
    const path = posix.join(relative, entry.name);
    if (entry.isDirectory()) found.push(...(await runtimeFilesUnder(directory, path)));
    else if (entry.name.endsWith('.ts') && !/\.(test|test-d|bench)\.ts$/.test(entry.name)) {
      found.push(path);
    }
  }
  return found;
}

/** The baseline: `area <name>` and `<from> -> <to>` lines, as the test and the check read them. */
function parseBaseline(text: string): { areas: Set<string>; pairs: Set<string> } {
  const areas = new Set<string>();
  const pairs = new Set<string>();
  for (const line of text.split('\n')) {
    if (line.startsWith('area ')) areas.add(line.slice('area '.length));
    else if (line.includes(' -> ')) pairs.add(line);
  }
  return { areas, pairs };
}

/**
 * The core area ratchet of ARCH N-G1 over `<root>/packages/core/src`, against `<root>/scripts/core-area-pairs.txt`.
 * Answers one line per violation, sorted; empty when the areas and pairs are the recorded ones. Reads files only.
 */
export async function checkCoreAreas(root: string): Promise<readonly string[]> {
  const source = join(root, 'packages/core/src');
  const baseline = parseBaseline(await readFile(join(root, 'scripts/core-area-pairs.txt'), 'utf8'));
  const folders = (await readdir(source, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && !skippedDirectories.has(entry.name))
    .map((entry) => entry.name);
  const areas = new Set([rootArea, ...folders]);
  const occurrences = new Map<string, string[]>();
  for (const file of await runtimeFilesUnder(source)) {
    const from = areaOf(file);
    const text = await readFile(join(source, file), 'utf8');
    for (const match of text.matchAll(relativeSpecifier)) {
      const specifier = match[2] ?? '';
      const to = areaOf(posix.join(posix.dirname(file), specifier));
      if (to === from) continue;
      const pair = `${from} -> ${to}`;
      occurrences.set(pair, [...(occurrences.get(pair) ?? []), `${file} imports ${specifier}`]);
    }
  }
  const violations: string[] = [];
  for (const area of areas) {
    if (!baseline.areas.has(area))
      violations.push(`area ${area}: new folder, list it in scripts/core-area-pairs.txt`);
  }
  for (const area of baseline.areas) {
    if (!areas.has(area))
      violations.push(
        `area ${area}: listed but no folder, remove it from scripts/core-area-pairs.txt`,
      );
  }
  for (const [pair, files] of occurrences) {
    if (baseline.pairs.has(pair)) continue;
    for (const use of files)
      violations.push(
        `packages/core/src/${use}: new pair ${pair}, list it in scripts/core-area-pairs.txt`,
      );
  }
  for (const pair of baseline.pairs) {
    if (!occurrences.has(pair))
      violations.push(
        `pair ${pair}: listed but no file uses it, remove it from scripts/core-area-pairs.txt`,
      );
  }
  return violations.sort();
}
