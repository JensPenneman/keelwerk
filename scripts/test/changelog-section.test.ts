import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'changelog-section.sh');
const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/** A repository with one commit that holds the given CHANGELOG.md. */
function repositoryWith(changelog: string): string {
  const root = mkdtempSync(join(tmpdir(), 'keelwerk-changelog-'));
  roots.push(root);
  writeFileSync(join(root, 'CHANGELOG.md'), changelog);
  const git = (...args: string[]) => {
    const run = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' });
    expect(run.status, run.stderr).toBe(0);
  };
  git('init', '--quiet');
  git('add', 'CHANGELOG.md');
  git(
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.test',
    '-c',
    'commit.gpgsign=false',
    'commit',
    '--quiet',
    '--no-verify',
    '-m',
    'changelog',
  );
  return root;
}

test('the first version section of a changelog over 64 KiB comes out exactly', () => {
  const section =
    '## [2.0.0](https://example.test/compare/v1.0.0...v2.0.0) (2026-12-10)\n\n### Features\n\n* one\n* two\n';
  const old = `## [1.0.0] (2026-01-01)\n\n${'* an older entry that fills the file\n'.repeat(3000)}\n`;
  const changelog = `# Changelog\n\n${section}\n${old}`;
  expect(Buffer.byteLength(changelog)).toBeGreaterThan(64 * 1024);
  const root = repositoryWith(changelog);
  const run = spawnSync('bash', [script, 'HEAD', '2.0.0'], { cwd: root, encoding: 'utf8' });
  expect(run.stderr).toBe('');
  expect(run.status).toBe(0);
  expect(run.stdout).toBe(section);
});
