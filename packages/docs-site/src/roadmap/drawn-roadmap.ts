import type { JoinedEntry, JoinedRoadmap } from './joined-roadmap.ts';

/** An entry as the timeline draws it: no source citation, page link or pull request. */
export type DrawnEntry = Omit<JoinedEntry, 'page' | 'pullRequest' | 'source'>;

/** The part of the joined roadmap that is sent to the browser. */
export interface DrawnRoadmap {
  readonly releases: readonly { readonly version: string; readonly date: string }[];
  readonly milestones: readonly DrawnEntry[];
  readonly items: readonly DrawnEntry[];
  readonly categories: JoinedRoadmap['categories'];
}
