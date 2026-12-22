// The layer guard of packages/core/src (ARCH N-G1). scripts/core-layers.txt orders the areas (the first
// folders of packages/core/src) in layers; an import from an area into a later one is "against the order"
// and is recorded, by kind, in scripts/core-back-imports.txt. The list may shrink; it never grows.
//
//   node scripts/check-core-areas.ts                 the absolute rules A1 to A6 (no git)
//   node scripts/check-core-areas.ts --write         rewrites the list from the imports, decides nothing
//   node scripts/check-core-areas.ts --ratchet [--base <rev>] [--tip <rev>]
//       the rules R1 and R2 for every commit of base..tip against its parent and for the range as a whole;
//       the base is --base, else $KEELWERK_CORE_LAYERS_BASE, else `git merge-base HEAD origin/main`;
//       the tip is --tip, else HEAD. With KEELWERK_CORE_LAYERS_REQUIRE_BASE=1 and no base it exits 2.
//       The tip is checked before the base: a tip that is no commit is a usage error. The flag
//       --fail-on-skip turns a skipped comparison (the base predates the kind list, or the base is the
//       tip) into exit 4, and makes the base required (no base: exit 2). --write with --ratchet is a
//       usage error, and so is --fail-on-skip without --ratchet. Exit codes: 0 holds, 1 ratchet refused, 2 base missing, 3 usage error,
//       4 comparison skipped; the first output line names the cause.
//       A commit declares a rename or a split with the trailer `Core-layers-carry: <old> -> <new>`
//       (paths under packages/core/src).
//
// Known limits. The guard reads imports from tokens (core-imports.ts, held equal to the TypeScript
// parser by scripts/test/core-imports-parity.test.ts) and refuses what it cannot read: a computed
// import(), createRequire, `import x = require()`, a triple-slash reference path. It does not follow
// what the code builds or loads by other means, such as a path assembled at run time, a re-export
// through a package, a package outside packages/ (examples, spikes), or a file read and evaluated. Deliberate obfuscation is left to review.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { importsOf, resolveImport } from './core-imports.ts';
import {
  exitCode,
  isSourceName,
  isTestFile,
  layerFile,
  listFile,
  listLine,
  parseLayers,
  runRatchet,
} from './core-ratchet.ts';

type Kind = 'type' | 'value';

interface Edge {
  readonly from: string;
  readonly to: string;
  readonly kind: Kind;
  readonly line: number;
}

const rootArea = '(root)';
const skippedDirectories = new Set(['node_modules', 'dist']);
const areaOf = (path: string): string =>
  path.includes('/') ? (path.split('/')[0] ?? '') : rootArea;

async function typeScriptFilesUnder(directory: string, relative = ''): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(join(directory, relative), { withFileTypes: true })) {
    if (skippedDirectories.has(entry.name)) continue;
    const path = relative === '' ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) found.push(...(await typeScriptFilesUnder(directory, path)));
    else if (isSourceName(entry.name)) found.push(path);
  }
  return found.sort();
}

/** The names of the workspace packages: the `name` of every packages/<folder>/package.json that reads. */
async function workspaceNames(root: string): Promise<readonly string[]> {
  const names: string[] = [];
  for (const entry of await readdir(join(root, 'packages'), { withFileTypes: true })) {
    const text = await readFile(join(root, 'packages', entry.name, 'package.json'), 'utf8').catch(
      () => '',
    );
    const name: unknown = text === '' ? undefined : (JSON.parse(text) as { name?: unknown }).name;
    if (typeof name === 'string') names.push(name);
  }
  return names;
}

/** The imports between the source files of `<root>/packages/core/src`; test files are never importers. */
async function readGraph(root: string): Promise<{
  readonly sources: readonly string[];
  readonly folders: readonly string[];
  readonly edges: readonly Edge[];
  readonly problems: readonly string[];
}> {
  const directory = join(root, 'packages/core/src');
  const all = await typeScriptFilesUnder(directory);
  const known = new Set(all);
  const sources = all.filter((path) => !isTestFile(path));
  const folders = (await readdir(directory, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && !skippedDirectories.has(entry.name))
    .map((entry) => entry.name);
  const edges: Edge[] = [];
  const problems: string[] = [];
  const packages = await workspaceNames(root);
  for (const from of sources) {
    const text = await readFile(join(directory, from), 'utf8');
    const found = importsOf(text);
    const at = (line: number): string => `packages/core/src/${from}:${line}`;
    for (const problem of found.problems) problems.push(`${at(problem.line)} ${problem.message}`);
    for (const { specifier, kind, line } of found.imports) {
      const other = packages.find((name) => specifier === name || specifier.startsWith(`${name}/`));
      if (other === '@keelwerk/core')
        problems.push(`${at(line)} imports the package itself (${specifier}): use a relative path`);
      else if (other !== undefined)
        problems.push(
          `${at(line)} imports the workspace package ${specifier}: core depends on no other package`,
        );
      else if (specifier.startsWith('#'))
        problems.push(`${at(line)} imports the subpath ${specifier}: core declares no # imports`);
      if (!specifier.startsWith('.')) continue;
      const to = resolveImport(from, specifier, known);
      if (to === undefined) problems.push(`${at(line)} unresolved import ${specifier}`);
      else if (isTestFile(to)) problems.push(`${at(line)} imports the test or bench file ${to}`);
      else if (from === 'version.ts')
        problems.push(`${at(line)} version.ts imports ${to}: it may import nothing`);
      else edges.push({ from, to, kind, line });
    }
  }
  return { sources, folders, edges, problems };
}

/** The edges against the order. The root index.ts may import everything, every area the root version.ts (which imports nothing). */
function againstOf(edges: readonly Edge[], order: readonly string[]): Edge[] {
  return edges.filter(({ from, to }) => {
    const fromArea = areaOf(from);
    const toArea = areaOf(to);
    if (fromArea === toArea || from === 'index.ts' || to === 'version.ts') return false;
    if (fromArea === rootArea) return false;
    if (toArea === rootArea) return true;
    const fromAt = order.indexOf(fromArea);
    const toAt = order.indexOf(toArea);
    return fromAt >= 0 && toAt >= 0 && toAt > fromAt;
  });
}

const keyOf = (edge: Edge): string => `${edge.kind} ${edge.from} -> ${edge.to}`;

/** The list lines for these imports: one per kind and file pair, sorted by code unit. */
const listOf = (against: readonly Edge[]): string[] => [...new Set(against.map(keyOf))].sort();

/** The areas a file could live in: from the latest area it imports to the earliest area of an importer. */
function windowOf(file: string, edges: readonly Edge[], order: readonly string[]): string {
  const at = (path: string): number => order.indexOf(areaOf(path));
  const low = Math.max(
    0,
    ...edges.filter((edge) => edge.from === file && at(edge.to) >= 0).map((edge) => at(edge.to)),
  );
  const high = Math.min(
    order.length - 1,
    ...edges
      .filter((edge) => edge.to === file && edge.from !== 'index.ts' && at(edge.from) >= 0)
      .map((edge) => at(edge.from)),
  );
  if (low > high) return 'no area';
  return low === high ? `${order[low]}` : `${order[low]} to ${order[high]}`;
}

/**
 * The absolute rules A1 to A6 over `<root>/packages/core/src`, the layer file and the recorded list.
 * Answers one line per violation, sorted; empty when the code and the files agree. Reads files only.
 */
async function checkCoreAreas(root: string): Promise<readonly string[]> {
  const layers = parseLayers(await readFile(join(root, layerFile), 'utf8'));
  const listText = await readFile(join(root, listFile), 'utf8');
  const graph = await readGraph(root);
  const violations = [...layers.problems, ...graph.problems];
  for (const folder of graph.folders) {
    if (!layers.layerOf.has(folder))
      violations.push(`packages/core/src/${folder}: folder is not in ${layerFile}`);
  }
  for (const area of layers.order) {
    if (!graph.folders.includes(area))
      violations.push(`${layerFile}: area ${area} has no folder in packages/core/src`);
  }
  for (const file of graph.sources) {
    if (areaOf(file) === rootArea && file !== 'index.ts' && file !== 'version.ts')
      violations.push(`packages/core/src/${file}: the root holds only index.ts and version.ts`);
  }
  const against = againstOf(graph.edges, layers.order);
  const current = new Set(against.map(keyOf));
  const lines = listText === '' ? [] : listText.split('\n');
  if (lines.pop() !== '' && listText !== '')
    violations.push(`${listFile}: must end with a newline`);
  const recorded = new Set(lines);
  if (lines.some((line, at) => at > 0 && (lines[at - 1] ?? '') >= line))
    violations.push(`${listFile}: lines must be sorted and unique`);
  for (const line of recorded) {
    if (!listLine.test(line)) violations.push(`${listFile}: unreadable line "${line}"`);
    else if (!current.has(line))
      violations.push(`${listFile}: ${line}: no longer against the order: remove it`);
  }
  const reported = new Set<string>();
  for (const edge of against) {
    const key = keyOf(edge);
    if (recorded.has(key) || reported.has(key)) continue;
    reported.add(key);
    const layer = (path: string): string => layers.layerOf.get(areaOf(path)) ?? 'root';
    violations.push(
      `packages/core/src/${edge.from}:${edge.line} imports ${edge.to} (${edge.kind}): ${areaOf(edge.from)} (${layer(edge.from)}) is before ${areaOf(edge.to)} (${layer(edge.to)}); the file could live in ${windowOf(edge.from, graph.edges, layers.order)}; move a file or change the design, never add a line`,
    );
  }
  return violations.sort();
}

/** Rewrites the list from the imports of the working tree; answers the number of lines. */
async function writeList(root: string): Promise<number> {
  const layers = parseLayers(await readFile(join(root, layerFile), 'utf8'));
  const lines = listOf(againstOf((await readGraph(root)).edges, layers.order));
  await writeFile(join(root, listFile), lines.map((line) => `${line}\n`).join(''));
  return lines.length;
}

async function main(args: readonly string[], env: NodeJS.ProcessEnv): Promise<number> {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const print = (lines: readonly string[]): void => {
    process.stdout.write(`${lines.join('\n')}\n`);
  };
  const flags = new Set(['--write', '--ratchet', '--fail-on-skip']);
  const valued = new Set(['--base', '--tip']);
  const given = new Map<string, string>();
  for (let at = 0; at < args.length; at++) {
    const arg = args[at] ?? '';
    const value = args[at + 1];
    if (valued.has(arg) && value !== undefined && !flags.has(value) && !valued.has(value))
      given.set(arg, args[++at] ?? '');
    else if (flags.has(arg)) given.set(arg, '');
    else {
      print([
        `core layers: usage error: ${valued.has(arg) ? `${arg} needs a value` : `unknown argument ${arg}`}`,
      ]);
      return exitCode.usage;
    }
  }
  if (given.has('--write') && given.has('--ratchet')) {
    print(['core layers: usage error: --write and --ratchet cannot be combined']);
    return exitCode.usage;
  }
  if (given.has('--fail-on-skip') && !given.has('--ratchet')) {
    print(['core layers: usage error: --fail-on-skip needs --ratchet']);
    return exitCode.usage;
  }
  if (given.has('--write')) {
    print([`${listFile}: ${await writeList(root)} lines`]);
    return 0;
  }
  if (given.has('--ratchet')) {
    const { out, code } = runRatchet(
      root,
      given.get('--base') ?? env.KEELWERK_CORE_LAYERS_BASE,
      given.get('--tip') ?? 'HEAD',
      {
        required: env.KEELWERK_CORE_LAYERS_REQUIRE_BASE === '1',
        failOnSkip: given.has('--fail-on-skip'),
      },
    );
    print(out);
    return code;
  }
  const violations = await checkCoreAreas(root);
  print(violations.length > 0 ? violations : ['core layers: ok']);
  return violations.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  // biome-ignore lint/style/noProcessEnv: the command-line entry reads the base from the environment
  process.exitCode = await main(process.argv.slice(2), process.env);
}

export { checkCoreAreas, typeScriptFilesUnder, writeList };
