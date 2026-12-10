import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { listFiles } from '../src/layout/list-files.ts';

describe('the files below a root', () => {
  test('a normal tree lists sorted, without dependencies, build output and caches', async () => {
    const root = await mkdtemp(join(tmpdir(), 'keelwerk-list-files-'));
    try {
      await mkdir(join(root, 'a', 'node_modules'), { recursive: true });
      await mkdir(join(root, 'dist'));
      await writeFile(join(root, 'b.txt'), '');
      await writeFile(join(root, 'a', 'z.ts'), '');
      await writeFile(join(root, 'a', 'node_modules', 'x.js'), '');
      await writeFile(join(root, 'dist', 'd.js'), '');
      expect(await listFiles(root)).toEqual(['a/z.ts', 'b.txt']);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test('a root that does not exist rejects', async () => {
    const root = await mkdtemp(join(tmpdir(), 'keelwerk-list-files-'));
    try {
      await expect(listFiles(join(root, 'missing'))).rejects.toThrow('ENOENT');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  test('a root that is a file rejects', async () => {
    const root = await mkdtemp(join(tmpdir(), 'keelwerk-list-files-'));
    try {
      const file = join(root, 'file.txt');
      await writeFile(file, '');
      await expect(listFiles(file)).rejects.toThrow('ENOTDIR');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
