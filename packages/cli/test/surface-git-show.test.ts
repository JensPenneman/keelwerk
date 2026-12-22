import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { gitShow } from '../src/commands/surface/git-show.ts';
import { initScratchRepository, type ScratchGit } from './support/init-scratch-repository.ts';
import { useScratchProject } from './support/scratch-project.ts';

describe('gitShow reads a file as the ref committed it', () => {
  const scratch = useScratchProject();
  /** A repository whose one commit holds `files`. */
  const committed = async (files: Readonly<Record<string, string>>) => {
    const project = await scratch();
    const git = await initScratchRepository(project.root);
    await project.write(files);
    await git('add', '--all');
    await git('commit', '--quiet', '-m', 'base');
    return { root: project.root, git };
  };
  /** Deletes the loose object that `HEAD:<path>` names, as a damaged object store would lack it. */
  const dropObject = async (root: string, git: ScratchGit, path: string) => {
    const id = (await git('rev-parse', `HEAD:${path}`)).stdout.trim();
    await rm(join(root, '.git', 'objects', id.slice(0, 2), id.slice(2)));
  };

  test('a path the ref holds gives its text, a path absent in the ref gives undefined', async () => {
    const { root } = await committed({ 'kept.txt': 'kept\n' });
    const read = await gitShow(root, 'HEAD');
    expect(await read('kept.txt')).toBe('kept\n');
    expect(await read('absent.txt')).toBeUndefined();
  });

  test('a file on disk that the ref does not hold gives undefined', async () => {
    const { root } = await committed({ 'kept.txt': 'kept\n' });
    await writeFile(`${root}/new.txt`, 'new\n');
    const read = await gitShow(root, 'HEAD');
    expect(await read('new.txt')).toBeUndefined();
  });

  test('a file whose object the repository cannot read throws, not undefined', async () => {
    const { root, git } = await committed({ 'kept.txt': 'kept\n' });
    await dropObject(root, git, 'kept.txt');
    const read = await gitShow(root, 'HEAD');
    await expect(read('kept.txt')).rejects.toThrow(/^Command failed: git /);
  });

  test('a directory whose tree the repository cannot read throws, not undefined', async () => {
    const { root, git } = await committed({ 'dir/kept.txt': 'kept\n' });
    await dropObject(root, git, 'dir');
    const read = await gitShow(root, 'HEAD');
    await expect(read('dir/kept.txt')).rejects.toThrow(/^Command failed: git /);
  });

  test('a root below the top level of the repository reads its paths from there', async () => {
    const { root } = await committed({ 'sub/kept.txt': 'kept\n' });
    const read = await gitShow(join(root, 'sub'), 'HEAD');
    expect(await read('kept.txt')).toBe('kept\n');
    expect(await read('absent.txt')).toBeUndefined();
  });
});
