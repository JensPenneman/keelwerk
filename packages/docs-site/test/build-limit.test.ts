import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { heapLimitMegabytes } from '../src/build-limit.ts';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts;
const steps = (script: string | undefined): readonly string[] =>
  (script ?? '').split('&&').map((step) => step.trim());

test('the heap limit is one number in one file', () => {
  expect(heapLimitMegabytes).toBeGreaterThanOrEqual(512);
  expect(read('src/bin/bounded.ts')).toContain('--max-old-space-size=');
  expect(read('src/bin/bounded.ts')).toContain('heapLimitMegabytes');
  expect(read('src/bin/bounded.ts')).not.toMatch(/max-old-space-size=\d/);
});

test('every script of the package but the dev server runs through the bounded runner', () => {
  for (const [name, script] of Object.entries(scripts)) {
    if (name === 'dev') {
      continue;
    }
    for (const step of steps(script)) {
      expect(step.startsWith('node src/bin/bounded.ts ') || step === 'pnpm run build').toBe(true);
    }
  }
});

test('the image builds the site through the package script and sets no heap limit of its own', () => {
  const dockerfile = read('Dockerfile');
  const commands = dockerfile.split('\n').filter((line) => line.startsWith('RUN '));
  const others = commands.filter(
    (command) =>
      /\b(?:node|pnpm)\b/.test(command) &&
      command !== 'RUN pnpm docs:build' &&
      !command.startsWith('RUN pnpm install --frozen-lockfile ') &&
      !command.startsWith('RUN npm install -g pnpm@'),
  );
  expect(others).toEqual([]);
  expect(commands).toContain('RUN pnpm docs:build');
  expect(dockerfile).not.toMatch(/max-old-space-size|NODE_OPTIONS/);
  expect(read('compose.yaml')).not.toMatch(/max-old-space-size|NODE_OPTIONS/);
  expect(read('../../package.json')).toContain(
    '"docs:build": "pnpm --filter @keelwerk/docs-site build"',
  );
  expect(read('../../package.json')).not.toMatch(/max-old-space-size/);
});
