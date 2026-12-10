import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';
import { checkCoreAreas } from '../check-core-areas.ts';
import { ratchet, type State } from '../core-ratchet.ts';

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const fixtures: string[] = [];

async function fixture(files: Readonly<Record<string, string>>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'core-areas-'));
  fixtures.push(root);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
  }
  return root;
}

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

const src = (path: string): string => `packages/core/src/${path}`;
const pointer = 'export const x = 1;\n';
const low = 'export const low = 1;\n';
const layers = 'base: a\nhigh: b c\n';

/** The problems of a small core: areas a, b and c in the order of `layers`, the given files and list lines. */
async function problemsOf(
  files: Readonly<Record<string, string>>,
  list: readonly string[] = [],
  layerText = layers,
): Promise<readonly string[]> {
  const root = await fixture({
    [src('index.ts')]: pointer,
    [src('a/a.ts')]: low,
    [src('b/b.ts')]: low,
    [src('c/c.ts')]: low,
    ...Object.fromEntries(Object.entries(files).map(([path, text]) => [src(path), text])),
    'scripts/core-layers.txt': `# comment\n${layerText}`,
    'scripts/core-back-imports.txt': list.map((line) => `${line}\n`).join(''),
  });
  return checkCoreAreas(root);
}

// Reads every file of packages/core/src (under a second).
test('the core layers and the recorded back imports are the real ones', async () => {
  expect(await checkCoreAreas(repositoryRoot)).toEqual([]);
});

test('A3: a value import into a later area that is not listed is reported with its window', async () => {
  expect(
    await problemsOf({ 'a/x.ts': "import { low } from '../b/b.ts';\nexport const x = low;\n" }),
  ).toEqual([
    'packages/core/src/a/x.ts:1 imports b/b.ts (value): a (base) is before b (high); the file could live in b to c; move a file or change the design, never add a line',
  ]);
});

test('A3: a listed line passes; a type line never covers a value import (A4 reports the stale type line)', async () => {
  const files = { 'a/x.ts': "import { low } from '../b/b.ts';\nexport const x = low;\n" };
  expect(await problemsOf(files, ['value a/x.ts -> b/b.ts'])).toEqual([]);
  expect(await problemsOf(files, ['type a/x.ts -> b/b.ts'])).toEqual([
    'packages/core/src/a/x.ts:1 imports b/b.ts (value): a (base) is before b (high); the file could live in b to c; move a file or change the design, never add a line',
    'scripts/core-back-imports.txt: type a/x.ts -> b/b.ts: no longer against the order: remove it',
  ]);
});

test('A3: an inline type specifier is a value import', async () => {
  const files = { 'a/x.ts': "import { type Low } from '../b/b.ts';\nexport type X = Low;\n" };
  const found = await problemsOf(files, ['type a/x.ts -> b/b.ts']);
  expect(found).toHaveLength(2);
  expect(found[0]).toContain('imports b/b.ts (value)');
  expect(found[1]).toContain('type a/x.ts -> b/b.ts: no longer against the order');
  expect(
    await problemsOf({ 'a/x.ts': "import type { Low } from '../b/b.ts';\n" }, [
      'type a/x.ts -> b/b.ts',
    ]),
  ).toEqual([]);
});

test('A3: forms of imports are found: export from, export type from, typeof import, import()', async () => {
  const text = [
    "export { low } from '../b/b.ts';",
    "export type { Low } from '../b/b.ts';",
    "export type T = typeof import('../c/c.ts');",
    'export const l = await import(`../c/c.ts`);',
    '',
  ].join('\n');
  expect(
    await problemsOf({ 'a/x.ts': text }, [
      'type a/x.ts -> b/b.ts',
      'type a/x.ts -> c/c.ts',
      'value a/x.ts -> b/b.ts',
      'value a/x.ts -> c/c.ts',
    ]),
  ).toEqual([]);
  const found = await problemsOf({ 'a/x.ts': text });
  expect(found.map((line) => line.slice(0, 52))).toEqual([
    'packages/core/src/a/x.ts:1 imports b/b.ts (value): a',
    'packages/core/src/a/x.ts:2 imports b/b.ts (type): a ',
    'packages/core/src/a/x.ts:3 imports c/c.ts (type): a ',
    'packages/core/src/a/x.ts:4 imports c/c.ts (value): a',
  ]);
});

test('A3: only the root index.ts may export from a later area, not a subpath entry', async () => {
  const entry = "export { low } from '../b/b.ts';\n";
  expect(await problemsOf({ 'index.ts': "export { low } from './b/b.ts';\n" })).toEqual([]);
  const found = await problemsOf({ 'a/index.ts': entry });
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('packages/core/src/a/index.ts:1 imports b/b.ts (value)');
});

test('A6: a computed or unresolved dynamic import is refused in every source file', async () => {
  expect(
    await problemsOf({
      'a/x.ts': 'export const x = await import(name);\n',
      'b/y.ts': `export const y = await import(\`../\${n}.ts\`);\n`,
      'c/z.ts': "import { nothing } from './missing.ts';\nexport const z = nothing;\n",
    }),
  ).toEqual([
    'packages/core/src/a/x.ts:1 dynamic import with a computed specifier',
    'packages/core/src/b/y.ts:1 dynamic import with a computed specifier',
    'packages/core/src/c/z.ts:1 unresolved import ./missing.ts',
  ]);
});

test('A4: a listed line whose import is gone is reported', async () => {
  expect(await problemsOf({}, ['value a/a.ts -> b/b.ts'])).toEqual([
    'scripts/core-back-imports.txt: value a/a.ts -> b/b.ts: no longer against the order: remove it',
  ]);
});

test('A5: the list is sorted, unique, readable and ends with a newline', async () => {
  const files = { 'a/x.ts': "import '../b/b.ts';\nimport '../c/c.ts';\n" };
  expect(await problemsOf(files, ['value a/x.ts -> c/c.ts', 'value a/x.ts -> b/b.ts'])).toEqual([
    'scripts/core-back-imports.txt: lines must be sorted and unique',
  ]);
  expect(
    await problemsOf(files, [
      'value a/x.ts -> b/b.ts',
      'value a/x.ts -> b/b.ts',
      'value a/x.ts -> c/c.ts',
    ]),
  ).toEqual(['scripts/core-back-imports.txt: lines must be sorted and unique']);
  expect(await problemsOf({}, ['junk'])).toEqual([
    'scripts/core-back-imports.txt: unreadable line "junk"',
  ]);
  const root = await fixture({
    [src('index.ts')]: pointer,
    [src('a/a.ts')]: low,
    'scripts/core-layers.txt': 'base: a\n',
    'scripts/core-back-imports.txt': 'value a/a.ts -> a/a.ts',
  });
  expect(await checkCoreAreas(root)).toContain(
    'scripts/core-back-imports.txt: must end with a newline',
  );
});

test('A1 and A2: folders and layer file agree, an area is listed once, the root has two files', async () => {
  expect(await problemsOf({ 'd/d.ts': low })).toEqual([
    'packages/core/src/d: folder is not in scripts/core-layers.txt',
  ]);
  expect(await problemsOf({}, [], 'base: a b c z\n')).toEqual([
    'scripts/core-layers.txt: area z has no folder in packages/core/src',
  ]);
  expect(await problemsOf({}, [], 'base: a b c\nhigh: c\n')).toEqual([
    'scripts/core-layers.txt: area c is listed twice',
  ]);
  expect(await problemsOf({}, [], 'base: a b c\nbad  line\n')).toEqual([
    'scripts/core-layers.txt: unreadable line "bad  line"',
  ]);
  expect(await problemsOf({ 'third.ts': low })).toEqual([
    'packages/core/src/third.ts: the root holds only index.ts and version.ts',
  ]);
});

test('text that only looks like an import is ignored, test files and the root files are free', async () => {
  const lookalikes = [
    "// import { low } from '../b/b.ts';",
    "/* import { low } from '../b/b.ts'; */",
    'export const s = "import { low } from \'../b/b.ts\'";',
    "export const t = `import { low } from '../b/b.ts'`;",
    `export const u = \`\${s} import('../b/b.ts')\`;`,
    "export const r = /import \\/ from '..\\/b\\/b.ts'/;",
    '',
  ].join('\n');
  expect(
    await problemsOf({
      'a/lookalikes.ts': lookalikes,
      'a/x.test.ts': "import { low } from '../b/b.ts';\n",
      'a/x.test-d.ts': "import type { Low } from '../b/b.ts';\n",
      'index.ts': "export * from './c/c.ts';\nexport * from './version.ts';\n",
      'version.ts': 'export const version = "1";\n',
      'c/uses-version.ts': "import { version } from '../version.ts';\nexport const v = version;\n",
    }),
  ).toEqual([]);
});

const layerState = (text: string, list: readonly string[], files: readonly string[]): State => ({
  layers: text,
  list,
  files,
});
const baseLayers = 'base: a b\nhigh: c\n';
const oldLine = 'value a/x.ts -> c/y.ts';
const baseState = layerState(baseLayers, [oldLine], ['a/x.ts', 'b/b.ts', 'c/y.ts']);

test('R2: a line added for a new import between files that both exist in the base is refused', async () => {
  const head = layerState(baseLayers, [oldLine, 'value b/b.ts -> c/y.ts'], baseState.files);
  expect(ratchet(baseState, head).refusals).toEqual([
    'R2 value b/b.ts -> c/y.ts: a new import against the order that pairs with no removed line; move a file or change the design, never add a line',
    'R2 value lines grew from 1 to 2',
  ]);
});

test('R2: a line may be removed; a moved file and a declared carry keep a line', async () => {
  expect(ratchet(baseState, layerState(baseLayers, [], baseState.files)).refusals).toEqual([]);
  const moved = layerState(baseLayers, ['value b/x.ts -> c/y.ts'], ['b/x.ts', 'b/b.ts', 'c/y.ts']);
  expect(ratchet(baseState, moved)).toEqual({
    refusals: [],
    pairs: [`value b/x.ts -> c/y.ts <- ${oldLine}`],
  });
  const renamed = layerState(
    baseLayers,
    ['value a/w.ts -> c/y.ts'],
    ['a/w.ts', 'b/b.ts', 'c/y.ts'],
  );
  expect(ratchet(baseState, renamed).refusals).toHaveLength(1);
  expect(ratchet(baseState, renamed, [['a/x.ts', 'a/w.ts']]).refusals).toEqual([]);
});

test('R2: a split whose parts both keep the import grows the list and stays refused with its carry', async () => {
  const head = layerState(
    baseLayers,
    ['value a/x1.ts -> c/y.ts', 'value a/x2.ts -> c/y.ts'],
    ['a/x1.ts', 'a/x2.ts', 'b/b.ts', 'c/y.ts'],
  );
  const carries = [
    ['a/x.ts', 'a/x1.ts'],
    ['a/x.ts', 'a/x2.ts'],
  ] as const;
  expect(ratchet(baseState, head, carries).refusals).toEqual([
    'R2 value a/x2.ts -> c/y.ts: a new import against the order that pairs with no removed line; move a file or change the design, never add a line',
    'R2 value lines grew from 1 to 2',
  ]);
});

test('R1: swapped areas, an area in another layer and a removed area with files are refused', async () => {
  const files = baseState.files;
  expect(ratchet(baseState, layerState('base: b a\nhigh: c\n', [oldLine], files)).refusals).toEqual(
    ['R1 existing areas reordered'],
  );
  expect(ratchet(baseState, layerState('base: a\nhigh: b c\n', [oldLine], files)).refusals).toEqual(
    ['R1 area b moved from layer base to high'],
  );
  expect(ratchet(baseState, layerState('base: a\nhigh: c\n', [oldLine], files)).refusals).toEqual([
    'R1 area b left scripts/core-layers.txt while its folder has source files',
  ]);
  expect(
    ratchet(baseState, layerState('base: a\nhigh: c\n', [oldLine], ['a/x.ts', 'c/y.ts'])).refusals,
  ).toEqual([]);
  expect(
    ratchet(baseState, layerState('high: c\nbase: a b\n', [oldLine], files)).refusals[0],
  ).toContain('R1 layers renamed, removed or reordered');
});

test('R1: new areas and new layers may be inserted anywhere', async () => {
  const text = 'first: n\nbase: a m b\nmid: l\nhigh: c\n';
  expect(
    ratchet(baseState, layerState(text, [oldLine], [...baseState.files, 'm/m.ts'])).refusals,
  ).toEqual([]);
});
