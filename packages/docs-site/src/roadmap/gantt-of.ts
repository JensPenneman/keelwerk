import type { JoinedEntry, JoinedRoadmap } from './joined-roadmap.ts';

/** A day is drawn only when it is a whole date; a month alone is not. */
function isDay(value: string | undefined): value is string {
  return value !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Mermaid's task syntax reserves the colon, the semicolon and the hash. */
function label(text: string): string {
  return text.replace(/[:;#]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** The line of a drawn entry, or `undefined` when the entry has no whole date to draw. */
function taskOf(entry: JoinedEntry): string | undefined {
  const { date, window } = entry;
  if (entry.status === 'built' && isDay(date)) {
    return `${label(entry.title)} :milestone, ${entry.id}, ${date}, 0d`;
  }
  if (isDay(window?.from) && isDay(window?.to)) {
    return `${label(entry.title)} :${entry.id}, ${window.from}, ${window.to}`;
  }
  if (isDay(window?.to)) {
    return `${label(entry.title)} due :milestone, ${entry.id}, ${window.to}, 0d`;
  }
  return undefined;
}

function sectionOf(name: string, entries: readonly JoinedEntry[]): readonly string[] {
  const drawn = entries.flatMap((entry) => {
    const task = taskOf(entry);
    return task === undefined ? [] : [{ entry, task }];
  });
  if (drawn.length === 0) {
    return [];
  }
  return [
    `  section ${name}`,
    ...drawn.map(({ task }) => `  ${task}`),
    ...drawn.map(({ entry }) => `  click ${entry.id} href "${entry.page}"`),
  ];
}

/**
 * The text between the roadmap markers: a Mermaid gantt of every entry that has a whole date (milestones,
 * one section per category), then the entries without one in a list. Nothing is drawn from a month or
 * from words, and no date is made up. Releases are not drawn here: a release pull request adds a heading
 * to CHANGELOG.md on its own, and the block must stay current without a rewrite on that branch.
 */
export function ganttOf(roadmap: JoinedRoadmap): string {
  const lines = [
    '```mermaid',
    'gantt',
    '  title Roadmap',
    '  dateFormat YYYY-MM-DD',
    '  axisFormat %Y-%m-%d',
    ...sectionOf('Milestones', roadmap.milestones),
    ...roadmap.categories.flatMap(({ id, style }) =>
      sectionOf(
        style.label,
        roadmap.items.filter((item) => item.category === id),
      ),
    ),
    '```',
  ];
  const undated = [...roadmap.milestones, ...roadmap.items].filter(
    (entry) => taskOf(entry) === undefined,
  );
  if (undated.length > 0) {
    lines.push(
      '',
      'Not yet dated:',
      '',
      ...undated.map(
        (entry) => `- ${entry.title} (${entry.window?.text ?? entry.status.replace('-', ' ')})`,
      ),
    );
  }
  return lines.join('\n');
}
