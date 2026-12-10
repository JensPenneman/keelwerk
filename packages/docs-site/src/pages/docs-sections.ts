import type { SiteSection } from './site-page.ts';

/**
 * The sections that live under `docs/`, in the order of the navigation; `docs/internal` is none.
 */
export const docsSections: readonly SiteSection[] = [
  'concepts',
  'flows',
  'reference',
  'guides',
  'roadmap',
];
