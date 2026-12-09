import type { JSX } from 'react';
import type { JoinedEntry } from '../src/roadmap/joined-roadmap.ts';

/** The cell of the entries without a whole date: each one a link, labelled with its window text, else "planned". */
export function TimelineUndated(props: { readonly entries: readonly JoinedEntry[] }): JSX.Element {
  return (
    <ul className="kw-undated">
      {props.entries.map((entry) => (
        <li key={entry.id}>
          <a href={entry.route}>{entry.title}</a> <span>{entry.window?.text ?? 'planned'}</span>
        </li>
      ))}
    </ul>
  );
}
