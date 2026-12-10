import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { checkGanttCurrency } from '../src/checks/check-gantt-currency.ts';
import { ganttOf } from '../src/roadmap/gantt-of.ts';
import { readRoadmap } from '../src/roadmap/read-roadmap.ts';
import { replaceRoadmapBlock } from '../src/roadmap/replace-roadmap-block.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { roadmapRoot } from './support/roadmap-root.ts';

const dataWith = (items: unknown[]): unknown => ({
  milestones: [
    {
      id: 'm1',
      title: 'M1',
      status: 'planned',
      page: 'README.md#m1',
      source: 'ruling 2026-12-09',
      window: { from: '2027-01', text: 'from late January 2027' },
    },
    {
      id: 'm2',
      title: 'M2: second',
      status: 'in-progress',
      page: 'README.md#m2',
      source: 'ruling 2026-12-09',
      window: { to: '2026-12-26', text: 'by 26 December' },
    },
  ],
  items,
});

test('the roadmap block of the roadmap page is current', () => {
  const { roadmap } = readRoadmap(repositoryRoot);
  expect(roadmap).toBeDefined();
  expect(
    checkGanttCurrency(
      repositoryRoot,
      roadmap ?? { releases: [], milestones: [], items: [], categories: [] },
    ),
  ).toEqual([]);
});

test('a hand edit between the markers is reported', () => {
  const page = '# Roadmap\n\n<!-- roadmap:start (x) -->\n<!-- roadmap:end -->\n';
  const { roadmap } = readRoadmap(roadmapRoot(dataWith([])));
  const written = replaceRoadmapBlock(
    page,
    ganttOf(roadmap ?? { releases: [], milestones: [], items: [], categories: [] }),
  );
  const root = roadmapRoot(dataWith([]), { 'docs/roadmap/README.md': written });
  const current = readRoadmap(root).roadmap;
  expect(current && checkGanttCurrency(root, current)).toEqual([]);
  const edited = roadmapRoot(dataWith([]), {
    'docs/roadmap/README.md': written.replace('M2 second due', 'M2 later'),
  });
  expect(current && checkGanttCurrency(edited, current)).toEqual([
    {
      file: 'docs/roadmap/README.md',
      message: 'the roadmap block is not current; run pnpm docs:roadmap',
    },
  ]);
});

test('an entry without a full date is listed under the diagram, never drawn', () => {
  const root = roadmapRoot(dataWith([]));
  const block = ganttOf(
    readRoadmap(root).roadmap ?? { releases: [], milestones: [], items: [], categories: [] },
  );
  expect(block).toContain('M2 second due :milestone, m2, 2026-12-26, 0d');
  expect(block).not.toContain('m1');
  expect(block).toContain('\nNot yet dated:\n\n- M1 (from late January 2027)');
  expect(block.startsWith('```mermaid\ngantt\n')).toBe(true);
});

test('a page without the marker pair is refused', () => {
  expect(() => replaceRoadmapBlock('# Roadmap\n', 'x')).toThrow(
    'docs/roadmap/README.md: expected one pair of roadmap markers',
  );
  expect(readFileSync(join(repositoryRoot, 'docs/roadmap/README.md'), 'utf8')).toContain(
    '<!-- roadmap:start',
  );
});

test('a new release heading in the changelog leaves the roadmap block current', () => {
  const page = '# Roadmap\n\n<!-- roadmap:start (x) -->\n<!-- roadmap:end -->\n';
  const written = replaceRoadmapBlock(
    page,
    ganttOf(
      readRoadmap(roadmapRoot(dataWith([]))).roadmap ?? {
        releases: [],
        milestones: [],
        items: [],
        categories: [],
      },
    ),
  );
  const changelog =
    '# Changelog\n\n## [0.3.0](https://example.org/compare/b...c) (2026-03-03)\n\n## [0.2.0](https://example.org/compare/a...b) (2026-02-02)\n\n## 0.1.0 (2026-01-01)\n';
  const root = roadmapRoot(dataWith([]), {
    'CHANGELOG.md': changelog,
    'docs/roadmap/README.md': written,
  });
  const { roadmap } = readRoadmap(root);
  expect(roadmap?.releases).toHaveLength(3);
  expect(roadmap && checkGanttCurrency(root, roadmap)).toEqual([]);
});
