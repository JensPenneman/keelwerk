import type { JSX } from 'react';
import { useEffect, useState } from 'react';
import { roadmap } from 'virtual-roadmap';
import type { JoinedEntry } from '../src/roadmap/joined-roadmap.ts';
import { dayNumber } from './timeline-day-number.ts';
import { TimelineEntry } from './timeline-entry.tsx';
import { TimelineFilter } from './timeline-filter.tsx';
import { isDated } from './timeline-is-dated.ts';
import { timelinePosition } from './timeline-position.ts';
import type { TimelineScale } from './timeline-scale.ts';
import { TimelineUndated } from './timeline-undated.tsx';

const statuses = [
  { id: 'built', label: 'Built' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'planned', label: 'Planned' },
] as const;

function toggled(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(set);
  if (!next.delete(id)) {
    next.add(id);
  }
  return next;
}

/** The days the track spans: the earliest and the latest whole date of the data, with a week of margin. */
function scaleOf(entries: readonly JoinedEntry[]): TimelineScale {
  const days = [
    ...roadmap.releases.map((release) => dayNumber(release.date)),
    ...entries.flatMap((entry) => [
      dayNumber(entry.date),
      dayNumber(entry.window?.from),
      dayNumber(entry.window?.to),
    ]),
  ].filter((day): day is number => day !== undefined);
  const start = Math.min(...days, Number.POSITIVE_INFINITY);
  const end = Math.max(...days, Number.NEGATIVE_INFINITY);
  return days.length === 0 ? { start: 0, span: 1 } : { start: start - 7, span: end - start + 14 };
}

/**
 * The roadmap as a timeline: a band of milestones, then one lane per category with its entries as
 * points, bars and due points, a line per release, and a marker for today that is set in the browser
 * only. Entries without a whole date wait in the "Not yet dated" column. Every entry is a link.
 */
export function RoadmapTimeline(): JSX.Element {
  const [shownStatuses, setShownStatuses] = useState<ReadonlySet<string>>(
    new Set(statuses.map((status) => status.id)),
  );
  const [shownCategories, setShownCategories] = useState<ReadonlySet<string>>(
    new Set(roadmap.categories.map((category) => category.id)),
  );
  const [today, setToday] = useState<string | undefined>(undefined);
  useEffect(() => {
    setToday(new Date().toISOString().slice(0, 10));
  }, []);
  const scale = scaleOf([...roadmap.milestones, ...roadmap.items]);
  const todayDay = dayNumber(today);
  const visible = (entry: JoinedEntry): boolean => shownStatuses.has(entry.status);
  const releaseLines = roadmap.releases.map((release) => {
    const day = dayNumber(release.date);
    return day === undefined ? undefined : (
      <i
        key={release.version}
        className="kw-release"
        style={{ left: `${timelinePosition(scale, day)}%` }}
        title={`v${release.version}`}
      >
        v{release.version}
      </i>
    );
  });
  const todayMarker =
    todayDay === undefined ||
    todayDay < scale.start ||
    todayDay > scale.start + scale.span ? undefined : (
      <b
        className="kw-today"
        data-today={today}
        style={{ left: `${timelinePosition(scale, todayDay)}%` }}
        title={`today, ${today}`}
      />
    );
  const milestones = roadmap.milestones.filter(visible);
  return (
    <section className="kw-timeline">
      <div className="kw-filters">
        <TimelineFilter
          name="status"
          legend="Status"
          options={statuses}
          checked={shownStatuses}
          onToggle={(id) => {
            setShownStatuses(toggled(shownStatuses, id));
          }}
        />
        <TimelineFilter
          name="category"
          legend="Category"
          options={roadmap.categories.map((category) => ({
            id: category.id,
            label: category.style.label,
          }))}
          checked={shownCategories}
          onToggle={(id) => {
            setShownCategories(toggled(shownCategories, id));
          }}
        />
      </div>
      <div className="kw-row kw-head">
        <span />
        <span>Timeline</span>
        <span>Not yet dated</span>
      </div>
      <div className="kw-row kw-milestones">
        <span className="kw-label">Milestones</span>
        <div className="kw-track">
          {releaseLines}
          {todayMarker}
          {milestones.filter(isDated).map((entry, row) => (
            <TimelineEntry key={entry.id} entry={entry} scale={scale} colour="#555555" row={row} />
          ))}
        </div>
        <TimelineUndated entries={milestones.filter((entry) => !isDated(entry))} />
      </div>
      {roadmap.categories
        .filter((category) => shownCategories.has(category.id))
        .map((category) => {
          const own = roadmap.items.filter(
            (entry) => entry.category === category.id && visible(entry),
          );
          return (
            <div key={category.id} className="kw-row kw-lane" data-lane={category.id}>
              <span className="kw-label" style={{ borderColor: category.style.colour }}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d={category.style.icon} fill={category.style.colour} />
                </svg>{' '}
                {category.style.label}
              </span>
              <div className="kw-track">
                {releaseLines}
                {todayMarker}
                {own.filter(isDated).map((entry, row) => (
                  <TimelineEntry
                    key={entry.id}
                    entry={entry}
                    scale={scale}
                    colour={category.style.colour}
                    row={row}
                  />
                ))}
              </div>
              <TimelineUndated entries={own.filter((entry) => !isDated(entry))} />
            </div>
          );
        })}
    </section>
  );
}
