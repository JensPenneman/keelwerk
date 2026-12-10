import type { SiteSection } from './site-page.ts';

/** The navigation label of every section, in navigation order. */
export const sectionLabels: Readonly<Record<SiteSection, string>> = {
  overview: 'Overview',
  concepts: 'Concepts',
  packages: 'Packages',
  flows: 'Flows',
  reference: 'Reference',
  guides: 'Guides',
  examples: 'Examples',
  roadmap: 'Roadmap',
};
