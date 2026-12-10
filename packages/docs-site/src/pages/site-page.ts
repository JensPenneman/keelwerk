/** The sections of the site, in the order of its navigation. */
export type SiteSection =
  | 'overview'
  | 'concepts'
  | 'packages'
  | 'flows'
  | 'reference'
  | 'guides'
  | 'examples'
  | 'roadmap';

/** One Markdown file that the site shows as a page. */
export interface SitePage {
  /** Path from the repository root, with forward slashes. */
  readonly path: string;
  readonly section: SiteSection;
  readonly route: string;
  readonly title: string;
  /** The package directory of a page that belongs to a package. */
  readonly packageDirectory?: string;
}
