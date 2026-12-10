import { expect, test } from 'vitest';
import { importsOf } from '../core-imports.ts';
import { exitCode, runRatchet } from '../core-ratchet.ts';
import { low, problemsOf, repositoryRoot } from './support/core-areas-fixture.ts';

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

const fooled = `${where('a/x.ts', 1)} the raw scan sees an import of ../b/b.ts that the finder does not (1 against 0): the two scans disagree`;

test('hole 7: the two lines that fool the finder are caught by the raw scan', async () => {
  const one = "if (a) /'/.test(s); import '../b/b.ts';\n";
  const two = "i++ / 2; await import('../b/b.ts');\n";
  expect(importsOf(one).imports).toEqual([]);
  expect(importsOf(two).imports).toEqual([]);
  expect(await problemsOf({ 'a/x.ts': one })).toEqual([fooled]);
  expect(await problemsOf({ 'a/x.ts': two })).toEqual([fooled]);
});

test('hole 7: a comment before code on the same line does not hide the code', async () => {
  for (const line of [
    "/* c */ if (a) /'/.test(s); import '../b/b.ts';",
    "/** c */ i++ / 2; await import('../b/b.ts');",
    "/* a */ /* b */ i++ / 2; await import('../b/b.ts');",
    "/*\n */ i++ / 2; await import('../b/b.ts');",
  ]) {
    expect(await problemsOf({ 'a/x.ts': `${line}\n` }), line).toHaveLength(1);
  }
});

test('hole 7: a corpus where both scans agree is green, comment lines are skipped', async () => {
  const corpus = [
    '/** Doc example:',
    " * import { low } from '../b/b.ts';",
    ' */',
    "// import('../b/b.ts')",
    "import type { Low } from '../b/b.ts';",
    'import {',
    '  low,',
    "} from '../c/c.ts';",
    "export { low as again } from '../b/b.ts';",
    'export const load = () => import(`../c/c.ts`);',
    "export type T = typeof import('../b/b.ts');",
    "const half = 1 / 2; // a division and a quote ' that the finder reads right",
    '',
  ].join('\n');
  const found = await problemsOf({ 'a/x.ts': corpus }, [
    'type a/x.ts -> b/b.ts',
    'value a/x.ts -> b/b.ts',
    'value a/x.ts -> c/c.ts',
  ]);
  expect(found).toEqual([]);
});

test('hole 7: import text in a string, a template or a regular expression is a disagreement, by line', async () => {
  const text = [
    'export const s = "import { low } from \'../b/b.ts\'";',
    "export const t = `import { low } from '../b/b.ts'`;",
    "export const r = /import \\/ from '..\\/b\\/b.ts'/;",
    '',
  ].join('\n');
  expect(importsOf(text).imports).toEqual([]);
  const found = await problemsOf({ 'a/x.ts': text });
  expect(found).toHaveLength(3);
  expect(found[0]).toContain('x.ts:1 the raw scan sees');
  expect(found[1]).toContain('x.ts:2 the raw scan sees');
  expect(found[2]).toContain('x.ts:3 the raw scan sees');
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
