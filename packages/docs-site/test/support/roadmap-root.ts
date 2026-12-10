import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repositoryRoot } from './repository-root.ts';
import { tempRoot } from './temp-root.ts';

/** A temporary root with a changelog, the repository's roadmap schema, a roadmap page and the given roadmap data. */
export function roadmapRoot(data: unknown, extra: Readonly<Record<string, string>> = {}): string {
  return tempRoot({
    'CHANGELOG.md':
      '# Changelog\n\n## [0.2.0](https://example.org/compare/a...b) (2026-02-02)\n\n## 0.1.0 (2026-01-01)\n',
    'docs/roadmap/roadmap.schema.json': readFileSync(
      join(repositoryRoot, 'docs/roadmap/roadmap.schema.json'),
      'utf8',
    ),
    'docs/roadmap/roadmap.json': JSON.stringify(data, null, 2),
    'docs/roadmap/README.md':
      '# Roadmap\n\n## Timeline\n\n<!-- roadmap:start (x) -->\n<!-- roadmap:end -->\n',
    ...extra,
  });
}
