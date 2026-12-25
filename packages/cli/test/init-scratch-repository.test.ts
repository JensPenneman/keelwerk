import { execFile } from 'node:child_process';
import { env } from 'node:process';
import { promisify } from 'node:util';
import { describe, expect, test } from 'vitest';
import { initScratchRepository } from './support/init-scratch-repository.ts';
import { useScratchProject } from './support/scratch-project.ts';

const run = promisify(execFile);

describe('initScratchRepository', () => {
  const scratch = useScratchProject();

  test('a repository made by the helper reports automatic maintenance and automatic gc off', async () => {
    const project = await scratch();
    const git = await initScratchRepository(project.root);
    expect((await git('config', '--local', '--get', 'maintenance.auto')).stdout).toBe('false\n');
    expect((await git('config', '--local', '--get', 'gc.auto')).stdout).toBe('0\n');
  });

  test('a commit in a repository made by the helper starts no background maintenance', async () => {
    const project = await scratch();
    const git = await initScratchRepository(project.root);
    await git('add', '--all');
    const commit = await run('git', ['commit', '--quiet', '-m', 'base'], {
      cwd: project.root,
      // biome-ignore lint/style/useNamingConvention: the name is git's environment variable
      env: { ...env, GIT_TRACE: '1' },
    });
    expect(commit.stderr).not.toContain('maintenance run');
    expect(commit.stderr).not.toContain('gc --auto');
  });
});
