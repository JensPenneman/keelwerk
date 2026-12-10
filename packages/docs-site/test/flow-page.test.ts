import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { expect, onTestFinished, test } from 'vitest';
import { checkBuiltSite } from '../src/checks/check-built-site.ts';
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

/** Markdown files that are no site page: their names must not reach the built site. */
const notPages: readonly string[] = [
  'docs/internal/secret-draft.md',
  'docs/stray-note.md',
  'docs/concepts/mdx-draft.mdx',
  'examples/demo-app/demo-notes.md',
  'spikes/spike-one/spike-notes.md',
  'packages/stray-file.md',
  'packages/module-api-keys/LICENSE-notes.md',
  'packages/module-api-keys/src/inner-readme.md',
  'packages/module-api-keys/docs/package-notes.md',
  'packages/module-api-keys/docs/internal/hidden-notes.md',
  'packages/module-api-keys/docs/internal/deep/deeper-notes.md',
  'packages/module-api-keys/src/deep/nested-readme.md',
  'docs/internal/deep/nested-draft.md',
  'examples/demo-app/deep/page-draft.md',
  'docs-old/old-docs-draft.md',
  'docs/concepts-old/old-concepts-draft.md',
  'packages/module-api-keys/README-old.md',
  'packages/module-api-keys/docs/flows-old/old-flows-draft.md',
];

/**
 * The repository of a pilot package: the flow page of the template's filled example and every file
 * it links to.
 */
function pilotRoot(without: readonly string[] = []): string {
  const files: Record<string, string> = {
    'README.md': '# Home\n\nThe home page.\n\n![The logo](./assets/logo.svg)\n',
    'assets/logo.svg':
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4"/></svg>\n',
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
    [`${flowsDirectory}/_underscore.md`]:
      '# Underscore\n\nA page whose name starts with an underscore.\n',
    ...Object.fromEntries(
      ['alone', 'max-lifetime', 'deactivation', 'secrecy'].map((name) => [
        `packages/module-api-keys/test/${name}.test.ts`,
        '',
      ]),
    ),
    [flowPath]: fixture,
    ...Object.fromEntries(notPages.map((path) => [path, '# Draft\n\nNot a page.\n'])),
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
  // Every file of the output is one the site may publish, and every route is a site page.
  expect(checkBuiltSite(out, sitePages(root))).toEqual([]);
  const leaks = notPages.map((path) => path.replace(/\.mdx?$/, ''));
  for (const file of built.filter((name) => /\.(html|js|json|txt|md)$/.test(name))) {
    const text = readFileSync(file, 'utf8');
    expect(text.includes('template=flow-page'), file).toBe(false);
    expect(text.includes('src: packages/'), file).toBe(false);
    for (const leak of leaks) {
      expect(text.includes(leak.split('/').pop() ?? leak), `${file} names ${leak}`).toBe(false);
    }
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
  // An inline relative image is bundled by the site: a site path or a data URL, never the
  // repository.
  const home = readFileSync(join(out, 'index.html'), 'utf8');
  const sources = [...home.matchAll(/<img[^>]*\ssrc="([^"]*)"/g)].map((match) => match[1] ?? '');
  expect(sources).toHaveLength(1);
  expect(sources[0]).toMatch(/^(?:\/static\/|data:)/);
  for (const file of built.filter((name) => /\.(html|js|css)$/.test(name))) {
    expect(readFileSync(file, 'utf8').includes('raw/main'), file).toBe(false);
  }
}, 120_000);
