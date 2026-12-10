import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { siteConfig } from '../src/site/site-config.ts';
import { repositoryRoot } from './support/repository-root.ts';

test("the site has no social link: the theme's stars counter would load from another site", () => {
  const links = siteConfig(repositoryRoot, 'unused').themeConfig?.socialLinks ?? [];
  expect(links).toEqual([]);
});

test('the site writes no sitemap until its address is chosen', () => {
  expect(siteConfig(repositoryRoot, 'unused').sitemap).toBe(false);
});

test('the image build never receives a local build: its output and dependencies are ignored', () => {
  const ignored = readFileSync(join(repositoryRoot, '.dockerignore'), 'utf8').split('\n');
  for (const pattern of ['**/dist', '**/node_modules', '**/.env', '**/compose.launchway*.yaml']) {
    expect(ignored, pattern).toContain(pattern);
  }
});
