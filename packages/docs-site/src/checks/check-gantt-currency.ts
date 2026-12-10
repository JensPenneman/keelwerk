import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DocsProblem } from '../docs-problem.ts';
import { ganttOf } from '../roadmap/gantt-of.ts';
import type { JoinedRoadmap } from '../roadmap/joined-roadmap.ts';
import { replaceRoadmapBlock } from '../roadmap/replace-roadmap-block.ts';

const roadmapPage = 'docs/roadmap/README.md';

/** The roadmap block of the roadmap page is exactly the one the data writes: a hand edit between the markers fails. */
export function checkGanttCurrency(root: string, roadmap: JoinedRoadmap): readonly DocsProblem[] {
  const markdown = readFileSync(join(root, roadmapPage), 'utf8');
  try {
    return replaceRoadmapBlock(markdown, ganttOf(roadmap)) === markdown
      ? []
      : [{ file: roadmapPage, message: 'the roadmap block is not current; run pnpm docs:roadmap' }];
  } catch (error) {
    return [{ file: roadmapPage, message: error instanceof Error ? error.message : String(error) }];
  }
}
