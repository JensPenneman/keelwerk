import { rmSync } from 'node:fs';
import type { ProcessRun } from '../../process-run.ts';
import { packageFixture } from './package-fixture.ts';

const roots: string[] = [];

type Answer = { code: number; output: string };

/** Removes every directory this module made or was given; call it after each case. */
export function removeRoots(): void {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
}

/** Remembers `dir` for `removeRoots`. */
export function track(dir: string): string {
  roots.push(dir);
  return dir;
}

export const id = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

/** A workspace of three packages, @x/a, @x/b and @x/c, at 0.1.0. */
export function root(): string {
  return track(
    packageFixture([
      {
        directory: 'c',
        manifest: { name: '@x/c', version: '0.1.0', dependencies: { '@x/b': '1' } },
      },
      {
        directory: 'b',
        manifest: { name: '@x/b', version: '0.1.0', dependencies: { '@x/a': '1' } },
      },
      { directory: 'a', manifest: { name: '@x/a', version: '0.1.0' } },
    ]),
  );
}

export function manifestOf(name: string, directory: string, change: object = {}): object {
  return {
    name,
    version: '0.1.0',
    license: 'MIT',
    engines: { node: '>=26' },
    repository: {
      type: 'git',
      url: 'git+https://github.com/JensPenneman/keelwerk.git',
      directory: `packages/${directory}`,
    },
    exports: { '.': { default: './dist/index.js' } },
    ...change,
  };
}

export interface Behaviour {
  readonly tarball?: (name: string) => object;
  readonly view?: (name: string, args: readonly string[]) => Answer;
  readonly list?: (name: string) => Answer;
  readonly dry?: (name: string) => Answer;
  readonly stage?: (name: string) => Answer;
  readonly tag?: string;
  readonly npm?: string;
  /** The packed content of dist/bin.js. */
  readonly binHead?: string;
}

/** A process runner that answers like npm, git and tar would, and the calls it saw. */
export function fake(behaviour: Behaviour = {}): { run: ProcessRun; calls: string[] } {
  const calls: string[] = [];
  const nameOf = (args: readonly string[]): string =>
    /x-([abc])-0\.1\.0\.tgz/.exec(args.join(' '))?.[1] ?? '';
  const run: ProcessRun = (program, args) => {
    calls.push([program, ...args].join(' '));
    const ok = (output: string): Promise<Answer> => Promise.resolve({ code: 0, output });
    if (program === 'git') return ok(behaviour.tag ?? 'v0.1.0\n');
    if (program === 'tar' && args[0] === '-xzOf' && args[2] === 'package/dist/bin.js') {
      return ok(behaviour.binHead ?? '#!/usr/bin/env node\nimport "./index.js";\n');
    }
    if (program === 'tar' && args[0] === '-xzOf') {
      const letter = nameOf(args);
      const name = `@x/${letter}`;
      return ok(JSON.stringify(behaviour.tarball?.(name) ?? manifestOf(name, letter)));
    }
    if (program === 'tar') {
      return ok('package/package.json\npackage/dist/index.js\npackage/dist/bin.js\n');
    }
    if (args[0] === '--version') return ok(behaviour.npm ?? '11.21.1\n');
    if (args[0] === 'view') {
      const name = /@x\/[abc]/.exec(args[1] ?? '')?.[0] ?? '';
      return Promise.resolve(behaviour.view?.(name, args) ?? { code: 1, output: 'E404' });
    }
    if (args[0] === 'stage' && args[1] === 'list') {
      const name = args[2] ?? '';
      return Promise.resolve(behaviour.list?.(name) ?? { code: 0, output: '[]' });
    }
    if (args[0] === 'stage' && args[1] === 'publish') {
      const name = `@x/${nameOf(args)}`;
      if (args.includes('--dry-run'))
        return Promise.resolve(behaviour.dry?.(name) ?? { code: 0, output: '' });
      return Promise.resolve(
        behaviour.stage?.(name) ?? { code: 0, output: `+ ${name}@0.1.0 (staged with id ${id})\n` },
      );
    }
    return ok('');
  };
  return { run, calls };
}

export function envOf(repository: string, ref: string, token: string): Record<string, string> {
  return Object.fromEntries([
    ['GITHUB_REPOSITORY', repository],
    ['GITHUB_REF', ref],
    ['NODE_AUTH_TOKEN', token],
  ]);
}
