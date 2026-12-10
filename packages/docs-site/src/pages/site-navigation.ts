import type { NavItem, Sidebar } from '@rspress/core';
import { categoryStyles } from '../categories/category-styles.ts';
import { packageCategories } from '../categories/package-categories.ts';
import { sectionLabels } from './section-labels.ts';
import type { SitePage, SiteSection } from './site-page.ts';

type SidebarEntry = Sidebar[string][number];

function item(page: SitePage): SidebarEntry {
  return { text: page.title, link: page.route };
}

/** The packages of the site grouped by category, each package page followed by its flow pages. */
function packageGroups(pages: readonly SitePage[]): SidebarEntry[] {
  const groups: SidebarEntry[] = [];
  for (const [category, style] of Object.entries(categoryStyles)) {
    const items: SidebarEntry[] = [];
    const directories = pages
      .filter(
        (page) =>
          page.section === 'packages' &&
          packageCategories[page.packageDirectory ?? ''] === category,
      )
      .map((page) => page.packageDirectory ?? '');
    for (const directory of directories) {
      items.push(
        ...pages
          .filter((page) => page.packageDirectory === directory)
          .sort(
            (left, right) => Number(left.section === 'flows') - Number(right.section === 'flows'),
          )
          .map(item),
      );
    }
    if (items.length > 0) {
      groups.push({ text: style.label, items, collapsible: true, collapsed: false });
    }
  }
  return groups;
}

/**
 * The navigation: one item per section that has a page, in section order, linking its first page;
 * and the sidebar by route prefix: `/packages/` groups the package pages by category, each followed by
 * its flows, `/docs/flows/` and `/docs/<section>/` list the pages of that section, `/examples/` the example apps.
 */
export function siteNavigation(pages: readonly SitePage[]): {
  readonly nav: readonly NavItem[];
  readonly sidebar: Sidebar;
} {
  const nav: NavItem[] = [];
  const sidebar: Record<string, SidebarEntry[]> = {};
  for (const section of Object.keys(sectionLabels) as SiteSection[]) {
    const own = pages.filter((page) => page.section === section);
    const first = own[0];
    if (first === undefined) {
      continue;
    }
    nav.push({ text: sectionLabels[section], link: first.route });
    if (section === 'packages') {
      sidebar['/packages/'] = packageGroups(pages);
    } else if (section !== 'overview') {
      const prefix = section === 'examples' ? 'examples/' : 'docs/';
      const sidebarOwn = own.filter((page) => page.path.startsWith(prefix));
      if (sidebarOwn.length > 0) {
        sidebar[section === 'examples' ? '/examples/' : `/docs/${section}/`] = sidebarOwn.map(item);
      }
    }
  }
  return { nav, sidebar };
}
