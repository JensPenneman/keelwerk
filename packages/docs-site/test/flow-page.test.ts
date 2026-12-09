import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { expect, onTestFinished, test } from 'vitest';
import { checkContent } from '../src/checks/check-content.ts';
import { checkLinks } from '../src/checks/check-links.ts';
import { checkMermaid } from '../src/checks/check-mermaid.ts';
import { sitePages } from '../src/pages/site-pages.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { tempRoot } from './support/temp-root.ts';

const flowsDirectory = 'packages/module-api-keys/docs/flows';
const flowPath = `${flowsDirectory}/create-a-key.md`;
const concept = 'docs/concepts/life-of-an-action-call.md';
const fixture = readFileSync(
  fileURLToPath(new URL('fixtures/create-a-key.md', import.meta.url)),
  'utf8',
);

/** The repository of a pilot package: the flow page of the template's filled example and every file it links to. */
function pilotRoot(without: readonly string[] = []): string {
  const files: Record<string, string> = {
    'README.md': '# Home\n\nThe home page.\n',
    'CHANGELOG.md': '# Changelog\n\n## 0.1.0 (2026-11-11)\n',
    'docs/roadmap/README.md':
      '# Roadmap\n\n## Timeline\n\nThe plan.\n\n<!-- roadmap:start (written by pnpm docs:roadmap) -->\n<!-- roadmap:end -->\n',
    'docs/roadmap/roadmap.json':
      '{ "$schema": "./roadmap.schema.json", "milestones": [], "items": [] }\n',
    'docs/roadmap/roadmap.schema.json': readFileSync(
      join(repositoryRoot, 'docs/roadmap/roadmap.schema.json'),
      'utf8',
    ),
    [concept]: '# Life of an action call\n\nThe common steps.\n',
    'packages/module-api-keys/README.md': '# @keelwerk/module-api-keys\n\nPersonal API keys.\n',
    [`${flowsDirectory}/README.md`]: '# API keys module flows\n\nEvery flow.\n',
    [`${flowsDirectory}/present-a-key.md`]: '# Present a key\n\nA key on a request.\n',
    [`${flowsDirectory}/revoke-a-key.md`]: '# Revoke a key\n\nEnd a key.\n',
    ...Object.fromEntries(
      ['alone', 'max-lifetime', 'deactivation', 'secrecy'].map((name) => [
        `packages/module-api-keys/test/${name}.test.ts`,
        '',
      ]),
    ),
    [flowPath]: fixture,
  };
  for (const path of without) {
    delete files[path];
  }
  return tempRoot(files);
}

function filesUnder(directory: string): readonly string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

test('the flow template page passes the link, content and Mermaid checks', async () => {
  const root = pilotRoot();
  const pages = sitePages(root);
  expect(pages.map((page) => page.path)).toContain(flowPath);
  expect(checkLinks(root, pages)).toEqual([]);
  expect(checkContent(root, pages)).toEqual([]);
  expect(await checkMermaid(root, pages)).toEqual([]);
});

test('a missing click target of the flow page is reported on the click line', () => {
  const root = pilotRoot([concept]);
  const clickLine =
    fixture.split('\n').findIndex((line) => line.trim().startsWith('click S1 href')) + 1;
  const problems = checkLinks(root, sitePages(root)).filter((problem) => problem.file === flowPath);
  expect(clickLine).toBeGreaterThan(0);
  expect(problems.map((problem) => problem.line)).toContain(clickLine);
  expect(problems.filter((problem) => problem.line !== clickLine).length).toBeGreaterThan(0);
});

test('the flow template page builds: comments are not shown and click links become routes', async () => {
  const root = pilotRoot();
  const out = join(root, 'out');
  onTestFinished(() => {
    rmSync(out, { recursive: true, force: true });
  });
  // A child process builds as production does: inside Vitest, NODE_ENV is "test", and the build then keeps sources and comments in its scripts.
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL('support/build-site.ts', import.meta.url)), root, out],
    {
      env: Object.fromEntries([['NODE_ENV', 'production']]),
      stdio: 'pipe',
    },
  );
  const built = filesUnder(out);
  expect(built.some((file) => file.endsWith('create-a-key.html'))).toBe(true);
  for (const file of built.filter((name) => /\.(html|js|json|txt|md)$/.test(name))) {
    const text = readFileSync(file, 'utf8');
    expect(text.includes('template=flow-page'), file).toBe(false);
    expect(text.includes('src: packages/'), file).toBe(false);
  }
  const scripts = built.filter(
    (file) => file.includes(`${join('out', 'static', 'js')}`) && file.endsWith('.js'),
  );
  const texts = scripts.map((file) => readFileSync(file, 'utf8'));
  // The diagram source sits in a script string, so its quotes are escaped there.
  const clickRoute = /click S1 href \\?"\/docs\/concepts\/life-of-an-action-call\\?"/;
  expect(texts.some((text) => clickRoute.test(text))).toBe(true);
  expect(texts.some((text) => text.includes('../../../../docs/concepts'))).toBe(false);
  const html = readFileSync(built.find((file) => file.endsWith('create-a-key.html')) ?? '', 'utf8');
  expect(html).toContain('href="/docs/concepts/life-of-an-action-call"');
}, 120_000);
