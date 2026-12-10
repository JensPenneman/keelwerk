import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { measureApp } from '../../../scripts/type-budgets/measure-app.ts';
import { measureProgram } from '../../../scripts/type-budgets/measure-program.ts';

const repo = fileURLToPath(new URL('../../..', import.meta.url));
const index = 'packages/type-budgets/src/index.ts';

test('a line with no program to subtract counts its whole program', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'measure-app-test-'));
  try {
    const app = { include: [index], recorded: 0, budget: 0 };
    expect(measureApp(repo, app, scratch)).toBe(measureProgram(repo, [index], scratch));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}, 300_000);

test('a line with a program to subtract counts what its files add to it', () => {
  const scratch = mkdtempSync(join(tmpdir(), 'measure-app-without-test-'));
  let files = '';
  try {
    // Fixtures that instantiate generics, so no side of the sum is 0. They sit in the ignored
    // .keelwerk folder because the program's rootDir is the repository.
    mkdirSync(join(repo, '.keelwerk'), { recursive: true });
    files = mkdtempSync(join(repo, '.keelwerk', 'measure-app-test-'));
    const tuple =
      "export type Tuple<N extends number, A extends unknown[] = []> = A['length'] extends N ? A : Tuple<N, [...A, 0]>;";
    writeFileSync(join(files, 'base.ts'), `${tuple}\nexport type Ten = Tuple<10>;\n`);
    writeFileSync(
      join(files, 'app.ts'),
      `import type { Tuple } from './base.ts';\nexport type Fifty = Tuple<50>;\n`,
    );
    const base = relative(repo, join(files, 'base.ts'));
    const app = relative(repo, join(files, 'app.ts'));
    const whole = measureProgram(repo, [app], scratch);
    const less = measureProgram(repo, [base], scratch);
    const counted = measureApp(
      repo,
      { include: [app], without: [base], recorded: 0, budget: 0 },
      scratch,
    );
    expect(less).toBeGreaterThan(0);
    expect(measureApp(repo, { include: [app], recorded: 0, budget: 0 }, scratch)).toBe(whole);
    expect(whole).toBeGreaterThan(0);
    expect(counted).toBe(whole - less);
    expect(counted).toBeGreaterThan(0);
    expect(counted).toBeLessThan(whole);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
    if (files !== '') rmSync(files, { recursive: true, force: true });
  }
}, 300_000);
