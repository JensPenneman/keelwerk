import fc from 'fast-check';
import type { RuleEntry } from '../../src/registry/rule-entry.ts';
import type { StorageRow } from '../../src/storage/storage-row.ts';
import { noteFields } from './export-desk.ts';
import { ruleEntry } from './fixtures.ts';

/** The id of the note every question is about. */
const noteId = '0193e4a0-0000-7000-8000-00000000000c';
/** The actions of a note the questions name. */
const actionNames = ['get', 'search', 'create', 'update', 'archive', 'stamp', 'open'] as const;

/** A condition as plain data, so a failing case prints as a rule reads. */
interface Comparison {
  readonly field: string;
  readonly op: string;
  readonly to: readonly string[];
}
type Where =
  | boolean
  | Comparison
  | { readonly not: Where }
  | { readonly [K in 'and' | 'or']?: readonly Where[] };
/** A rule as plain data. */
interface RuleSpec {
  readonly effect: 'allow' | 'deny';
  readonly over: 'note' | 'module' | 'commands';
  readonly actions: readonly string[];
  readonly where?: Where;
  readonly check?: Where;
  readonly fields?: readonly string[];
}

const everyOp = ['eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'contains', 'startsWith'];
const comparison: fc.Arbitrary<Where> = fc
  .constantFrom('id', 'replies', ...Object.keys(noteFields))
  .chain((field): fc.Arbitrary<Where> => {
    if (field === 'replies') return fc.constant({ field, op: 'some', to: [] });
    const { texts, operands = texts, ops = everyOp } = noteFields[field] ?? { texts: [noteId] };
    const about = (op: fc.Arbitrary<string>, to: fc.Arbitrary<readonly string[]>) =>
      fc.record({ field: fc.constant(field), op, to });
    const values = fc.constantFrom(...operands);
    return fc.oneof(
      { weight: 4, arbitrary: about(fc.constantFrom(...ops), fc.tuple(values)) },
      {
        weight: 1,
        arbitrary: about(fc.constantFrom('in', 'nin'), fc.uniqueArray(values, { maxLength: 2 })),
      },
      { weight: 1, arbitrary: about(fc.constantFrom('empty', 'filled'), fc.constant([])) },
    );
  });
const where = fc.letrec<{ node: Where }>((tie) => ({
  node: fc.oneof(
    { maxDepth: 2, depthSize: 'small' },
    { weight: 6, arbitrary: comparison },
    { weight: 1, arbitrary: fc.boolean() },
    { weight: 1, arbitrary: fc.record({ not: tie('node') }) },
    {
      weight: 1,
      arbitrary: fc.record({ and: fc.array(tie('node'), { minLength: 1, maxLength: 2 }) }),
    },
    {
      weight: 1,
      arbitrary: fc.record({ or: fc.array(tie('node'), { minLength: 1, maxLength: 2 }) }),
    },
  ),
})).node;
const named = [
  '*',
  'read',
  'write',
  'set',
  ...actionNames.flatMap((name) => [name, `desk.note.${name}`]),
  'desk.publish',
];
/** Any rule over the notes, the module or every command. */
const ruleSpec: fc.Arbitrary<RuleSpec> = fc.record(
  {
    effect: fc.constantFrom('allow', 'deny'),
    over: fc.oneof(
      { weight: 6, arbitrary: fc.constant('note' as const) },
      { weight: 1, arbitrary: fc.constantFrom('module' as const, 'commands' as const) },
    ),
    actions: fc.uniqueArray(fc.constantFrom(...named), { minLength: 1, maxLength: 2 }),
    where,
    check: fc.oneof(fc.boolean(), where),
    fields: fc.uniqueArray(fc.constantFrom('hint', 'title', 'count'), { maxLength: 2 }),
  },
  { requiredKeys: ['effect', 'over', 'actions'] },
);
/** A note as plain data: the text of each field that has a value. */
type NoteSpec = Readonly<Record<string, string | readonly string[]>>;

/** Any note, by the texts of its fields. */
const noteSpec = fc.record(
  Object.fromEntries(
    Object.entries(noteFields).map(([name, { texts, many }]) => [
      name,
      many === true
        ? fc.uniqueArray(fc.constantFrom(...texts), { maxLength: 2 })
        : fc.constantFrom(...texts),
    ]),
  ),
  { requiredKeys: [] },
) as unknown as fc.Arbitrary<NoteSpec>;

/** The condition as a rule's author writes it. */
function written(spec: Where): boolean | Record<string, unknown> {
  if (typeof spec === 'boolean') return spec;
  if ('field' in spec) {
    const { field, op, to } = spec;
    if (op === 'some') return { [field]: { some: { title: 'a' } } };
    if (op === 'empty' || op === 'filled') return { [field]: { isNull: op === 'empty' } };
    const values = to.map((value) => noteFields[field]?.read(value) ?? value);
    return { [field]: { [op]: op === 'in' || op === 'nin' ? values : values[0] } };
  }
  const inner = (one: Where) => {
    const made = written(one);
    // A boolean stands alone: inside another condition it is one over no part.
    return typeof made === 'boolean' ? (made ? { and: [] } : { or: [] }) : made;
  };
  if ('not' in spec) return { not: inner(spec.not) };
  return spec.and === undefined ? { or: (spec.or ?? []).map(inner) } : { and: spec.and.map(inner) };
}

const subjects = {
  note: { module: 'desk', entity: 'note' },
  module: { module: 'desk' },
  commands: { kinds: ['command'] },
} as const;

/** The registry entry of a rule given as plain data. */
function ruleOf(spec: RuleSpec, at: number): RuleEntry {
  const { effect, over, actions, where: selects, check, fields } = spec;
  return ruleEntry({
    id: `desk.rule${at}`,
    effect,
    actions,
    subject: subjects[over],
    ...(selects === undefined ? {} : { where: () => written(selects) }),
    ...(check === undefined ? {} : { check: () => written(check) }),
    ...(fields === undefined ? {} : { fields }),
    ...(effect === 'deny' ? { reason: 'Closed.' } : {}),
  });
}

/** The stored row of a note given as plain data. */
function noteOf(spec: NoteSpec): StorageRow {
  const values = Object.entries(spec).map(([name, given]) => {
    const { read, def } = noteFields[name] as (typeof noteFields)[string];
    if (typeof given === 'string') return [name, read(given)];
    const items = given.map(read);
    return [name, (def as { kind: string }).kind === 'set' ? new Set(items) : items];
  });
  return { id: noteId, ...Object.fromEntries(values) };
}

export type { NoteSpec, RuleSpec };
export { actionNames, noteId, noteOf, noteSpec, ruleOf, ruleSpec };
