import type { CategoryStyle } from '../categories/category-style.ts';
import type { PackageCategory } from '../categories/package-category.ts';
import type { ChangelogRelease } from './changelog-release.ts';
import type { RoadmapEntry } from './roadmap-data.ts';

/** An entry with what the join adds: the date of its release and the route of its page. */
export interface JoinedEntry extends RoadmapEntry {
  readonly category?: PackageCategory;
  /** The date of the release heading in CHANGELOG.md; only on a built entry. */
  readonly date?: string;
  readonly route: string;
}

/** The roadmap data joined with the changelog: what the timeline and the gantt block draw. */
export interface JoinedRoadmap {
  readonly releases: readonly ChangelogRelease[];
  readonly milestones: readonly JoinedEntry[];
  readonly items: readonly JoinedEntry[];
  readonly categories: readonly { readonly id: PackageCategory; readonly style: CategoryStyle }[];
}
