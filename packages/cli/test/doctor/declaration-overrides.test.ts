import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { checkDeclarationSizes } from '../../src/doctor/check-declaration-sizes.ts';
import type { LayoutWorkspace } from '../../src/layout/layout-workspace.ts';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

/** The messages of the size check for one module of 350 bytes, under budgets with these overrides. */
async function messagesWith(overrides: object): Promise<readonly string[]> {
  const root = await mkdtemp(join(tmpdir(), 'kw-doctor-sizes-'));
  roots.push(root);
  const files = {
    'scripts/type-budgets/budgets.json': JSON.stringify({
      declarations: { manifestBytes: 100, packageBytes: 300, exempt: [], overrides },
    }),
    'packages/module-shop/dist/src/module.generated.d.ts': 'x'.repeat(350),
  };
  for (const [path, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  }
  const workspace = {
    root,
    modules: [{ dir: 'packages/module-shop' }],
  } as unknown as LayoutWorkspace;
  return (await checkDeclarationSizes(workspace)).map((finding) => finding.message);
}

const manifest = 'module.generated.d.ts is 350 bytes, the budget is 100';
const total = 'the declarations are 350 bytes, the budget is 300';

describe('declaration size overrides', () => {
  test('an override raises the limits of its own package: no finding', async () => {
    const shop = { manifestBytes: 400, packageBytes: 400, reason: 'test' };
    expect(await messagesWith({ 'packages/module-shop': shop })).toEqual([]);
  });

  test('a package without an override keeps the default limits and gets a finding', async () => {
    const other = { manifestBytes: 400, packageBytes: 400, reason: 'test' };
    expect(await messagesWith({ 'packages/module-other': other })).toEqual([manifest, total]);
  });

  test('the manifest and package overrides apply independently', async () => {
    const manifestOnly = { manifestBytes: 400, reason: 'test' };
    expect(await messagesWith({ 'packages/module-shop': manifestOnly })).toEqual([total]);
    const packageOnly = { packageBytes: 400, reason: 'test' };
    expect(await messagesWith({ 'packages/module-shop': packageOnly })).toEqual([manifest]);
  });
});
