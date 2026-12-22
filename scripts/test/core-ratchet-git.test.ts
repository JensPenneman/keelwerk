import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { writeList } from '../check-core-areas.ts';
import { runRatchet } from '../core-ratchet.ts';

const roots: string[] = [];
const required = { required: true, failOnSkip: false };
const optional = { required: false, failOnSkip: false };

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

/** A small git repository of a core with areas a, b and c; `commit` writes files, rebuilds the list and commits. */
async function repository(): Promise<{
  readonly root: string;
  readonly commit: (
    files: Readonly<Record<string, string>>,
    message: string,
    list?: boolean,
  ) => Promise<string>;
}> {
  const root = await mkdtemp(join(tmpdir(), 'core-ratchet-'));
  roots.push(root);
  const git = (...args: string[]): string =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
      { cwd: root, encoding: 'utf8' },
    ).trim();
  git('init', '-q');
  const commit = async (
    files: Readonly<Record<string, string>>,
    message: string,
    list = true,
  ): Promise<string> => {
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true });
      await writeFile(join(root, path), text);
    }
    if (list) await writeList(root);
    git('add', '-A');
    git('commit', '-q', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  return { root, commit };
}

const src = (path: string): string => `packages/core/src/${path}`;
const low = 'export const low = 1;\n';
const core = {
  'scripts/core-layers.txt': 'base: a\nhigh: b c\n',
  [src('index.ts')]: 'export const x = 1;\n',
  [src('a/a.ts')]: low,
  [src('b/b.ts')]: low,
  [src('c/c.ts')]: low,
};
const importing = "import { low } from '../b/b.ts';\nexport const x = low;\n";

test('a base without a kind list is skipped, a missing base fails when required', async () => {
  const { root, commit } = await repository();
  const first = await commit(core, 'core without a list', false);
  const second = await commit({}, 'the list');
  expect(runRatchet(root, first, second, required)).toEqual({
    out: [
      'core layers: comparison skipped: base predates the kind list',
      `${second.slice(0, 8)}: base predates the kind list: not checked`,
      `range ${first.slice(0, 8)}..${second.slice(0, 8)}: base predates the kind list: not checked`,
    ],
    code: 0,
  });
  expect(runRatchet(root, first, second, { required: true, failOnSkip: true }).code).toBe(4);
  expect(runRatchet(root, undefined, 'HEAD', required).code).toBe(2);
  expect(runRatchet(root, undefined, 'HEAD', optional).code).toBe(0);
  expect(runRatchet(root, 'no-such-revision', 'HEAD', optional).code).toBe(2);
});

test('a hand-added line is refused per commit and for the range; a declared carry holds', async () => {
  const { root, commit } = await repository();
  await commit(core, 'core without a list', false);
  const base = await commit({}, 'the list');
  const added = await commit({ [src('a/x.ts')]: importing }, 'a new import against the order');
  const refused = runRatchet(root, base, added, required);
  expect(refused.code).toBe(1);
  expect(refused.out).toEqual([
    'core layers: ratchet refused',
    `${added.slice(0, 8)}: R2 value a/x.ts -> b/b.ts: a new import against the order that pairs with no removed line; move a file or change the design, never add a line`,
    `${added.slice(0, 8)}: R2 value lines grew from 0 to 1`,
    `range ${base.slice(0, 8)}..${added.slice(0, 8)}: R2 value a/x.ts -> b/b.ts: a new import against the order that pairs with no removed line; move a file or change the design, never add a line`,
    `range ${base.slice(0, 8)}..${added.slice(0, 8)}: R2 value lines grew from 0 to 1`,
  ]);
  const root2 = await repository();
  await root2.commit(core, 'core without a list', false);
  const start = await root2.commit({ [src('a/x.ts')]: importing }, 'the list with one line');
  await rm(join(root2.root, src('a/x.ts')));
  const renamed = await root2.commit(
    { [src('a/w.ts')]: importing },
    'rename\n\nCore-layers-carry: a/x.ts -> a/w.ts',
  );
  const held = runRatchet(root2.root, start, renamed, required);
  expect(held.code).toBe(0);
  expect(held.out).toContain(`${renamed.slice(0, 8)}: carry a/x.ts -> a/w.ts`);
  expect(held.out).toContain(
    `${renamed.slice(0, 8)}: pair value a/w.ts -> b/b.ts <- value a/x.ts -> b/b.ts`,
  );
  const bare = await root2.commit({ [src('a/v.ts')]: importing }, 'rename without the trailer');
  await rm(join(root2.root, src('a/w.ts')));
  const dropped = await root2.commit({}, 'drop one');
  expect(runRatchet(root2.root, renamed, bare, required).code).toBe(1);
  expect(runRatchet(root2.root, bare, dropped, required).code).toBe(0);
});

test('the tip is checked before the base, and --fail-on-skip requires a base', async () => {
  const lone = await repository();
  await lone.commit({ [src('a/a.ts')]: 'export const a = 1;\n' }, 'one commit', false);
  const strict = { required: false, failOnSkip: true };
  const badTip = runRatchet(lone.root, 'no-such-revision', 'no-such-tip', optional);
  expect(badTip.code).toBe(3);
  expect(badTip.out[0]).toContain('usage error');
  expect(runRatchet(lone.root, undefined, 'HEAD', optional).code).toBe(0);
  const noBase = runRatchet(lone.root, undefined, 'HEAD', strict);
  expect(noBase.code).toBe(2);
  expect(noBase.out[0]).toContain('base missing');
});
