import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { parseExtendedDiagnostics } from '../../../scripts/type-budgets/parse-extended-diagnostics.ts';
import { runCountedTsc } from '../../../scripts/type-budgets/run-counted-tsc.ts';

const repo = fileURLToPath(new URL('../../..', import.meta.url));

test('one instantiation costs something, and a type that eight files instantiate alike is counted once', () => {
  const dir = mkdtempSync(join(tmpdir(), 'run-counted-tsc-test-'));
  try {
    writeFileSync(
      join(dir, 'deep.ts'),
      "export type Tuple<N extends number, A extends unknown[] = []> = A['length'] extends N ? A : Tuple<N, [...A, 0]>;\n",
    );
    const units = Array.from({ length: 8 }, (_, index) => `u${index + 1}.ts`);
    for (const unit of units) {
      writeFileSync(
        join(dir, unit),
        "import type { Tuple } from './deep.ts'; export type Fifty = [Tuple<50>];\n",
      );
    }
    const instantiations = (files: readonly string[]): number => {
      const config = `${files.length}.json`;
      writeFileSync(
        join(dir, config),
        JSON.stringify({
          compilerOptions: {
            noEmit: true,
            strict: true,
            skipLibCheck: true,
            types: [],
            allowImportingTsExtensions: true,
          },
          files,
        }),
      );
      const parsed = parseExtendedDiagnostics(runCountedTsc(repo, ['-p', config], dir));
      // The files compile clean, or their counts mean nothing.
      expect(parsed.errors).toEqual([]);
      return parsed.instantiations;
    };
    const c0 = instantiations(['deep.ts']);
    const c1 = instantiations(['deep.ts', units[0] ?? '']);
    const c8 = instantiations(['deep.ts', ...units]);
    expect(c1 - c0).toBeGreaterThan(100);
    expect(c8 - c1).toBeLessThan((c1 - c0) / 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 300_000);
