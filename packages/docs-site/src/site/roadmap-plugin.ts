import type { RspressPlugin } from '@rspress/core';
import type { DrawnEntry, DrawnRoadmap } from '../roadmap/drawn-roadmap.ts';
import type { JoinedEntry } from '../roadmap/joined-roadmap.ts';
import { readRoadmap } from '../roadmap/read-roadmap.ts';

function drawn(entry: JoinedEntry): DrawnEntry {
  const { page: _page, pullRequest: _pullRequest, source: _source, ...rest } = entry;
  return rest;
}

/**
 * Hands the roadmap to the theme as the module `virtual-roadmap`, reduced to what the timeline
 * draws: the source citations (`docs/internal/...:69`) never reach the served script. The build
 * stops when the data has a problem.
 */
export function roadmapPlugin(root: string): RspressPlugin {
  return {
    name: 'keelwerk-roadmap',
    addRuntimeModules: () => {
      const { roadmap, problems } = readRoadmap(root);
      if (roadmap === undefined || problems.length > 0) {
        throw new Error(
          `roadmap: ${problems.map((problem) => `${problem.file}${problem.line === undefined ? '' : `:${problem.line}`}: ${problem.message}`).join('\n')}`,
        );
      }
      const sent: DrawnRoadmap = {
        releases: roadmap.releases.map(({ version, date }) => ({ version, date })),
        milestones: roadmap.milestones.map(drawn),
        items: roadmap.items.map(drawn),
        categories: roadmap.categories,
      };
      return { 'virtual-roadmap': `export const roadmap = ${JSON.stringify(sent)}` };
    },
  };
}
