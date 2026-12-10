import { expect, test } from 'vitest';
import { siteNavigation } from '../src/pages/site-navigation.ts';
import type { SitePage } from '../src/pages/site-page.ts';

const page = (
  path: string,
  section: SitePage['section'],
  title: string,
  packageDirectory?: string,
): SitePage => ({
  path,
  section,
  route: `/${path.replace(/\.md$/, '')}`,
  title,
  ...(packageDirectory === undefined ? {} : { packageDirectory }),
});

test('a section without a page is left out', () => {
  const { nav, sidebar } = siteNavigation([
    page('README.md', 'overview', 'Home'),
    page('docs/roadmap/README.md', 'roadmap', 'Roadmap'),
  ]);
  expect(nav).toEqual([
    { text: 'Overview', link: '/README' },
    { text: 'Roadmap', link: '/docs/roadmap/README' },
  ]);
  expect(Object.keys(sidebar)).toEqual(['/docs/roadmap/']);
});

test('the README of an example app is listed under /examples/', () => {
  const { nav, sidebar } = siteNavigation([
    page('examples/portal/apps/portal/README.md', 'examples', 'Portal app'),
  ]);
  expect(nav).toEqual([{ text: 'Examples', link: '/examples/portal/apps/portal/README' }]);
  expect(sidebar['/examples/']).toEqual([
    { text: 'Portal app', link: '/examples/portal/apps/portal/README' },
  ]);
});

test('packages are grouped by category in category order, each followed by its flows', () => {
  const { sidebar } = siteNavigation([
    page('packages/module-auth/README.md', 'packages', 'auth', 'module-auth'),
    page('packages/module-auth/docs/flows/login.md', 'flows', 'Log in', 'module-auth'),
    page('packages/core/README.md', 'packages', 'core', 'core'),
    page('packages/events/README.md', 'packages', 'events', 'events'),
  ]);
  expect(sidebar['/packages/']).toEqual([
    {
      text: 'Kernel',
      items: [{ text: 'core', link: '/packages/core/README' }],
      collapsible: true,
      collapsed: false,
    },
    {
      text: 'Runtime services',
      items: [{ text: 'events', link: '/packages/events/README' }],
      collapsible: true,
      collapsed: false,
    },
    {
      text: 'Modules',
      items: [
        { text: 'auth', link: '/packages/module-auth/README' },
        { text: 'Log in', link: '/packages/module-auth/docs/flows/login' },
      ],
      collapsible: true,
      collapsed: false,
    },
  ]);
});
