import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';
import { checkCoreAreas } from '../check-core-areas.ts';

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

// Reads every file of packages/core/src, which takes seconds on a loaded machine: more than the default.
test('the core areas and pairs are the recorded ones', async () => {
  expect(await checkCoreAreas(repositoryRoot)).toEqual([]);
}, 60_000);

test('a folder that is not listed is reported', async () => {
  const root = await fixture({
    'packages/core/src/index.ts': 'export const x = 1;\n',
    'packages/core/src/a/a.ts': 'export const a = 1;\n',
    'scripts/core-area-pairs.txt': 'area (root)\n',
  });
  expect(await checkCoreAreas(root)).toEqual([
    'area a: new folder, list it in scripts/core-area-pairs.txt',
  ]);
});

test('a pair that is not listed is reported with its file and import', async () => {
  const root = await fixture({
    'packages/core/src/index.ts': 'export const x = 1;\n',
    'packages/core/src/a/a.ts': "import { b } from '../b/b.ts';\nexport const a = b;\n",
    'packages/core/src/b/b.ts': 'export const b = 1;\n',
    'scripts/core-area-pairs.txt': 'area (root)\narea a\narea b\n',
  });
  expect(await checkCoreAreas(root)).toEqual([
    'packages/core/src/a/a.ts imports ../b/b.ts: new pair a -> b, list it in scripts/core-area-pairs.txt',
  ]);
});

test('a listed pair that no file uses is reported', async () => {
  const root = await fixture({
    'packages/core/src/index.ts': 'export const x = 1;\n',
    'packages/core/src/a/a.ts': 'export const a = 1;\n',
    'scripts/core-area-pairs.txt': 'area (root)\narea a\n(root) -> a\n',
  });
  expect(await checkCoreAreas(root)).toEqual([
    'pair (root) -> a: listed but no file uses it, remove it from scripts/core-area-pairs.txt',
  ]);
});

test('a file in the root reaches a folder, and a test file is left out', async () => {
  const root = await fixture({
    'packages/core/src/index.ts': "export { a } from './a/a.ts';\n",
    'packages/core/src/a/a.ts': 'export const a = 1;\n',
    'packages/core/src/a/a.test.ts': "import { b } from '../b/b.ts';\nexport const t = b;\n",
    'scripts/core-area-pairs.txt': '(root) -> a\narea (root)\narea a\n',
  });
  expect(await checkCoreAreas(root)).toEqual([]);
});
