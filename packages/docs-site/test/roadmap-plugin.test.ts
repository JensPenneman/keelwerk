import { expect, test } from 'vitest';
import { roadmapPlugin } from '../src/site/roadmap-plugin.ts';
import { roadmapRoot } from './support/roadmap-root.ts';

test('the module sent to the browser holds what the timeline draws and no source citation', async () => {
  const root = roadmapRoot(
    {
      milestones: [
        {
          id: 'm1',
          title: 'First',
          status: 'built',
          release: '0.2.0',
          page: 'README.md',
          pullRequest: 7,
          source: 'docs/internal/roadmap.md:69',
        },
      ],
      items: [],
    },
    { 'docs/internal/roadmap.md': '\n'.repeat(70) },
  );
  const modules = await roadmapPlugin(root).addRuntimeModules?.(
    {} as Parameters<NonNullable<ReturnType<typeof roadmapPlugin>['addRuntimeModules']>>[0],
    true,
  );
  const code = modules?.['virtual-roadmap'] ?? '';
  expect(code).toContain('"id":"m1"');
  expect(code).toContain('"route":"/docs/roadmap/README"');
  expect(code).toContain('"date":"2026-02-02"');
  for (const hidden of ['docs/internal', 'source', 'pullRequest', '"page"', '"line"']) {
    expect(code, hidden).not.toContain(hidden);
  }
});
