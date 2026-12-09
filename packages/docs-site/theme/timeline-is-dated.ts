import type { JoinedEntry } from '../src/roadmap/joined-roadmap.ts';
import { dayNumber } from './timeline-day-number.ts';

/** True when the entry has a whole date to draw: a release date, or an end date of its window. */
export function isDated(entry: JoinedEntry): boolean {
  return (
    (entry.status === 'built' && dayNumber(entry.date) !== undefined) ||
    dayNumber(entry.window?.to) !== undefined
  );
}
