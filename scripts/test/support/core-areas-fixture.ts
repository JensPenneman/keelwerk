import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach } from 'vitest';
import { checkCoreAreas } from '../../check-core-areas.ts';

const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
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
const pointer = 'const x = 1;\n';
const low = 'const low = 1;\n';
const layers = 'base: a\nhigh: b c\n';

/** The problems of a small core: areas a, b and c in the order of `layers`, the given files and list lines. */
async function problemsOf(
  files: Readonly<Record<string, string>>,
  list: readonly string[] = [],
  layerText = layers,
  extra: Readonly<Record<string, string>> = {},
): Promise<readonly string[]> {
  const root = await fixture({
    'packages/core/package.json': '{ "name": "@keelwerk/core" }\n',
    [src('index.ts')]: pointer,
    [src('a/a.ts')]: low,
    [src('b/b.ts')]: low,
    [src('c/c.ts')]: low,
    ...Object.fromEntries(Object.entries(files).map(([path, text]) => [src(path), text])),
    'scripts/core-layers.txt': `# comment\n${layerText}`,
    'scripts/core-back-imports.txt': list.map((line) => `${line}\n`).join(''),
    ...extra,
  });
  return checkCoreAreas(root);
}

export { fixture, layers, low, pointer, problemsOf, repositoryRoot, src };
