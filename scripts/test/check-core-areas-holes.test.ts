import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import process from 'node:process';
import { expect, test } from 'vitest';
import { importsOf } from '../core-imports.ts';
import { exitCode, runRatchet } from '../core-ratchet.ts';
import { layers, low, problemsOf, repositoryRoot } from './support/core-areas-fixture.ts';

const where = (path: string, line: number): string => `packages/core/src/${path}:${line}`;

test('hole 1: a source file may not import a test, test-d or bench file', async () => {
  const found = await problemsOf({
    'a/y.test.ts': "import { low } from '../c/c.ts';\n",
    'a/y.test-d.ts': low,
    'a/y.bench.ts': low,
    'a/x.ts': "import './y.test.ts';\nexport * from './y.test-d.ts';\nimport './y.bench.ts';\n",
  });
  expect(found).toEqual([
    `${where('a/x.ts', 1)} imports the test or bench file a/y.test.ts`,
    `${where('a/x.ts', 2)} imports the test or bench file a/y.test-d.ts`,
    `${where('a/x.ts', 3)} imports the test or bench file a/y.bench.ts`,
  ]);
});

test('hole 1: .mts, .cts and .tsx files are scanned like .ts files and their test names are test files', async () => {
  const found = await problemsOf({
    'a/m.mts': "import '../b/b.ts';\n",
    'a/c.cts': "import '../b/b.ts';\n",
    'a/t.tsx': "import '../b/b.ts';\n",
    'a/m.test.mts': "import '../b/b.ts';\n",
    'a/t.test.tsx': "import '../b/b.ts';\n",
  });
  expect(found.map((line) => line.slice(0, 44))).toEqual([
    `${where('a/c.cts', 1)} imports b/b.ts (`,
    `${where('a/m.mts', 1)} imports b/b.ts (`,
    `${where('a/t.tsx', 1)} imports b/b.ts (`,
  ]);
});

test('hole 4: version.ts imports nothing, so it cannot carry a low file to a high area', async () => {
  const found = await problemsOf({
    'version.ts': "export { low } from './b/b.ts';\n",
    'a/x.ts': "import { low } from '../version.ts';\nexport const x = low;\n",
  });
  expect(found).toEqual([
    `${where('version.ts', 1)} version.ts imports b/b.ts: it may import nothing`,
  ]);
});

test('hole 5: a bare specifier naming the package itself is refused', async () => {
  expect(
    await problemsOf({
      'a/x.ts': "import { a } from '@keelwerk/core';\nimport('@keelwerk/core/wire');\n",
    }),
  ).toEqual([
    `${where('a/x.ts', 1)} imports the package itself (@keelwerk/core): use a relative path`,
    `${where('a/x.ts', 2)} imports the package itself (@keelwerk/core/wire): use a relative path`,
  ]);
});

test('hole 6: createRequire and a triple-slash reference path are refused', async () => {
  expect(
    await problemsOf({
      'a/x.ts':
        "/// <reference path='../b/b.ts' />\nimport { createRequire } from 'node:module';\n",
      'a/y.ts':
        '// createRequire in a comment is fine\nexport const r = module.createRequire(url);\n',
    }),
  ).toEqual([
    `${where('a/x.ts', 1)} triple-slash reference path is not allowed`,
    `${where('a/x.ts', 2)} createRequire is not allowed`,
    `${where('a/y.ts', 2)} createRequire is not allowed`,
  ]);
});

test('the finder is not fooled by a regex after a condition or a division after ++', async () => {
  for (const text of [
    "if (a) /'/.test(s); import '../b/b.ts';\n",
    "i++ / 2; await import(\n'../b/b.ts');\n",
  ])
    expect(importsOf(text).imports).toHaveLength(1);
});

test('legal code stays green: a split import, a type import, a comment and strings with import text', async () => {
  const text = [
    'export const load = async () => await import(',
    "  './y.ts'",
    ');',
    'import { type A } from',
    "  './y.ts';",
    "const s = \"import { x } from '../b/b.ts'\"; // import '../c/c.ts'",
    "const t = `from '../b/b.ts'`;",
    "const r = /import '..\\/b'/;",
    'export type { A };',
    '',
  ].join('\n');
  expect(await problemsOf({ 'a/x.ts': text, 'a/y.ts': 'export type A = 1;\n' })).toEqual([]);
});

const refused = (path: string, line: number, message: string): string =>
  `${where(path, line)} ${message}`;

test('a bare specifier of another workspace package and a # subpath are refused', async () => {
  const found = await problemsOf(
    {
      'a/x.ts':
        "import '@keelwerk/other';\nimport('@keelwerk/other/deep');\nimport '#internal/x';\nimport 'vitest';\n",
    },
    [],
    layers,
    { 'packages/other/package.json': '{ "name": "@keelwerk/other" }\n' },
  );
  expect(found).toEqual([
    refused(
      'a/x.ts',
      1,
      'imports the workspace package @keelwerk/other: core depends on no other package',
    ),
    refused(
      'a/x.ts',
      2,
      'imports the workspace package @keelwerk/other/deep: core depends on no other package',
    ),
    refused('a/x.ts', 3, 'imports the subpath #internal/x: core declares no # imports'),
  ]);
});

test('hole 9: the exit codes and the first line name the cause', () => {
  const given = { required: false, failOnSkip: false };
  const missing = runRatchet(repositoryRoot, 'no-such-revision', 'HEAD', given);
  expect(missing.code).toBe(exitCode.baseMissing);
  expect(missing.out[0]).toContain('base missing');
  const usage = runRatchet(repositoryRoot, 'HEAD', 'no-such-tip', given);
  expect(usage.code).toBe(exitCode.usage);
  expect(usage.out[0]).toContain('usage error');
  const same = runRatchet(repositoryRoot, 'HEAD', 'HEAD', given);
  expect(same.code).toBe(exitCode.holds);
  const skipped = runRatchet(repositoryRoot, 'HEAD', 'HEAD', { ...given, failOnSkip: true });
  expect(skipped.code).toBe(exitCode.skipped);
  expect(skipped.out[0]).toContain('comparison skipped');
  expect(new Set(Object.values(exitCode)).size).toBe(5);
});

test('--write with --ratchet, and --fail-on-skip alone, are usage errors', () => {
  const script = join(repositoryRoot, 'scripts/check-core-areas.ts');
  for (const args of [['--write', '--ratchet'], ['--fail-on-skip']]) {
    const run = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    expect(run.status).toBe(exitCode.usage);
    expect(run.stdout).toContain('usage error');
  }
});
