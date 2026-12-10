import type { JSX } from 'react';

/** One group of checkboxes; `name` is the filter (`status` or `category`) and every option is shown while it is checked. */
export function TimelineFilter(props: {
  readonly name: 'status' | 'category';
  readonly legend: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly checked: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
}): JSX.Element {
  return (
    <fieldset className="kw-filter" data-filter={props.name}>
      <legend>{props.legend}</legend>
      {props.options.map((option) => (
        <label key={option.id}>
          <input
            type="checkbox"
            checked={props.checked.has(option.id)}
            onChange={() => {
              props.onToggle(option.id);
            }}
          />{' '}
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
