import type { JSX } from 'react';
import type { JoinedEntry } from '../src/roadmap/joined-roadmap.ts';
import { dayNumber } from './timeline-day-number.ts';
import { timelinePosition } from './timeline-position.ts';
import type { TimelineScale } from './timeline-scale.ts';

/** One entry on a track: a point at its release date, a bar for a window with two dates, a due point for one end date. */
export function TimelineEntry(props: {
  readonly entry: JoinedEntry;
  readonly scale: TimelineScale;
  readonly colour: string;
  readonly row: number;
}): JSX.Element | undefined {
  const { entry, scale, colour, row } = props;
  const top = `${row * 1.7}rem`;
  const built = entry.status === 'built' ? dayNumber(entry.date) : undefined;
  const from = dayNumber(entry.window?.from);
  const to = dayNumber(entry.window?.to);
  const title = `${entry.title} (${entry.status.replace('-', ' ')})`;
  if (built !== undefined) {
    return (
      <a
        className="kw-entry kw-point"
        href={entry.route}
        title={title}
        style={{ top, left: `${timelinePosition(scale, built)}%`, background: colour }}
      >
        {entry.title}
      </a>
    );
  }
  if (from !== undefined && to !== undefined) {
    const left = timelinePosition(scale, from);
    return (
      <a
        className="kw-entry kw-bar"
        href={entry.route}
        title={title}
        style={{
          top,
          left: `${left}%`,
          width: `${timelinePosition(scale, to) - left}%`,
          background: colour,
        }}
      >
        {entry.title}
      </a>
    );
  }
  if (to !== undefined) {
    return (
      <a
        className="kw-entry kw-due"
        href={entry.route}
        title={title}
        style={{ top, left: `${timelinePosition(scale, to)}%`, borderColor: colour }}
      >
        {entry.title}
      </a>
    );
  }
  return undefined;
}
