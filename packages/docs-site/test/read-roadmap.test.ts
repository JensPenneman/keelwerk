import { expect, test } from 'vitest';
import { changelogReleases } from '../src/roadmap/changelog-releases.ts';
import { readRoadmap } from '../src/roadmap/read-roadmap.ts';
import { repositoryRoot } from './support/repository-root.ts';
import { roadmapRoot } from './support/roadmap-root.ts';

const entry = (id: string, more: Record<string, unknown> = {}): Record<string, unknown> => ({
  id,
  title: id,
  status: 'planned',
  page: 'README.md',
  source: 'CHANGELOG.md:1',
  ...more,
});

const messagesOf = (milestones: unknown[], items: unknown[] = []): readonly string[] =>
  readRoadmap(roadmapRoot({ milestones, items })).problems.map((problem) => problem.message);

test('the repository roadmap passes its schema and joins the changelog', () => {
  const { roadmap, problems } = readRoadmap(repositoryRoot);
  expect(problems).toEqual([]);
  expect(roadmap?.categories.map((category) => category.id)).toHaveLength(6);
  expect(roadmap?.items.every((item) => item.status !== 'built' || item.date !== undefined)).toBe(
    true,
  );
});

test('a built entry whose release is no CHANGELOG heading is reported', () => {
  expect(messagesOf([entry('a', { status: 'built', release: '9.9.9' })])).toEqual([
    'a: release 9.9.9 is no heading of CHANGELOG.md',
  ]);
  const { roadmap } = readRoadmap(
    roadmapRoot({ milestones: [entry('a', { status: 'built', release: '0.2.0' })], items: [] }),
  );
  expect(roadmap?.milestones[0]).toMatchObject({
    date: '2026-02-02',
    route: '/docs/roadmap/README',
  });
});

test('a built entry with a window, an open entry with a release, a window ending before it starts, a duplicate id, a missing source line and a ruling source on an entry without a window are reported', () => {
  expect(
    messagesOf([
      entry('built-window', {
        status: 'built',
        release: '0.1.0',
        window: { to: '2026-03-01', text: 't' },
      }),
      entry('open-release', { release: '0.1.0' }),
      entry('backwards', { window: { from: '2026-05-01', to: '2026-04-01', text: 't' } }),
      entry('twice'),
      entry('twice'),
      entry('far-line', { source: 'CHANGELOG.md:999' }),
      entry('no-file', { source: 'gone.md:1' }),
      entry('ruling', { source: 'ruling 2026-12-09' }),
    ]),
  ).toEqual([
    'built-window: a built entry has no window',
    'open-release: only a built entry has a release',
    'backwards: the window ends before it starts',
    'twice: the id is used twice',
    'far-line: the source CHANGELOG.md:999 names a line the file does not have',
    'no-file: the source gone.md:1 names a file that does not exist',
    'ruling: a ruling is the source of an entry with a window only',
  ]);
});

test('a schema violation is reported with the entry line', () => {
  const { problems } = readRoadmap(
    roadmapRoot({ milestones: [{ ...entry('bad'), colour: 'red' }], items: [] }),
  );
  expect(problems).toEqual([
    expect.objectContaining({ file: 'docs/roadmap/roadmap.json', line: 4 }),
  ]);
});

test('both CHANGELOG heading forms are read', () => {
  expect(
    changelogReleases(
      '# Changelog\n\n## [0.1.0](https://x/compare/a...b) (2026-01-01)\n\n## [0.3.5](https://x/compare/a...b) (2026-12-09)\n\n## 0.0.9 (2025-12-31)\n',
    ),
  ).toEqual([
    { version: '0.3.5', date: '2026-12-09', line: 5 },
    { version: '0.1.0', date: '2026-01-01', line: 3 },
    { version: '0.0.9', date: '2025-12-31', line: 7 },
  ]);
});
