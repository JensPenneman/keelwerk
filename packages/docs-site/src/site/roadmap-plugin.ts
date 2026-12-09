import type { RspressPlugin } from '@rspress/core';
import { readRoadmap } from '../roadmap/read-roadmap.ts';

/** Hands the joined roadmap to the theme as the module `virtual-roadmap`; the build stops when the data has a problem. */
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
      return { 'virtual-roadmap': `export const roadmap = ${JSON.stringify(roadmap)}` };
    },
  };
}
