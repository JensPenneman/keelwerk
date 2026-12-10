import type { TimelineScale } from './timeline-scale.ts';

/** The place of a day on the track in percent, kept inside the track. */
export function timelinePosition(scale: TimelineScale, day: number): number {
  return Math.min(100, Math.max(0, ((day - scale.start) / scale.span) * 100));
}
