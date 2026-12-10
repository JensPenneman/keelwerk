import type { PackageCategory } from '../categories/package-category.ts';

export type RoadmapStatus = 'built' | 'in-progress' | 'planned';

/** The planned time of an entry: a day (`YYYY-MM-DD`) or a month (`YYYY-MM`), and the words the page shows. */
export interface RoadmapWindow {
  readonly from?: string;
  readonly to?: string;
  readonly text: string;
}

export interface RoadmapEntry {
  readonly id: string;
  readonly title: string;
  readonly status: RoadmapStatus;
  /** The first release that holds the entry; only on a built entry. */
  readonly release?: string;
  readonly window?: RoadmapWindow;
  /** A link relative to `docs/roadmap/`, with an optional `#anchor`. */
  readonly page: string;
  readonly pullRequest?: number;
  /** `path:line` of the fact the entry rests on, or `ruling YYYY-MM-DD` for a window the owner gave. */
  readonly source: string;
}

export interface RoadmapItem extends RoadmapEntry {
  readonly category: PackageCategory;
}

/** The content of `docs/roadmap/roadmap.json` (its `$schema` member aside). */
export interface RoadmapData {
  readonly milestones: readonly RoadmapEntry[];
  readonly items: readonly RoadmapItem[];
}
