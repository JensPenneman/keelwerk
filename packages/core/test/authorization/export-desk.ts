import { defineVersionChange } from '../../src/api-versions/define-version-change.ts';
import { defineApiVersions } from '../../src/dsl/define-api-versions.ts';
import { defineEntity } from '../../src/dsl/define-entity.ts';
import { field } from '../../src/fields/field.ts';
import { relation } from '../../src/fields/relation.ts';
import { buildRegistry } from '../../src/registry/build-registry.ts';
import { deriveSurface } from '../../src/surface/derive-surface.ts';
import type { FieldNode } from '../../src/surface/field-node.ts';
import { appOf, makeModule } from '../registry-kit.ts';

const ids = ['0193e4a0-0000-7000-8000-00000000000a', '0193e4a0-0000-7000-8000-00000000000b'];
const anyCase = ids.flatMap((id) => [id, id.toUpperCase()]);
const text = (value: string): unknown => value;
const instant = (value: string): unknown => Temporal.Instant.from(value);
const day = (value: string): unknown => Temporal.PlainDate.from(value);

/** One field of a note: its definition, texts that stand for its values, and how a text is read. */
interface NoteField {
  readonly def: object;
  readonly texts: readonly string[];
  /** The texts a rule compares with, where a rule may write more than a row stores. */
  readonly operands?: readonly string[];
  /** The operators over one value the field answers in a rule; default: every one. */
  readonly ops?: readonly string[];
  readonly read: (value: string) => unknown;
  readonly many?: true;
}

const prices = ['9.5', '9.50', '10', '-0.0'];
const words = ['a', 'A', 'a.b', 'a-b', '^a', ''];
const days = ['2026-12-24', '2026-12-25'];

/** A field of every kind a rule compares. */
const noteFields: Readonly<Record<string, NoteField>> = {
  title: { def: field.string(), texts: words, read: text },
  body: { def: field.text(), texts: words, read: text },
  hint: { def: field.string().maskable(), texts: words, read: text },
  status: { def: field.enum(['open', 'locked']), texts: ['open', 'locked'], read: text },
  owner: { def: field.subject(), texts: ['ada', 'bob'], read: text },
  zone: { def: field.timeZone(), texts: ['UTC', 'Europe/Brussels'], read: text },
  done: { def: field.boolean(), texts: ['true', 'false'], read: (value) => value === 'true' },
  count: { def: field.integer(), texts: ['0', '5', '10'], read: Number },
  score: { def: field.float(), texts: ['0', '5', '9.5'], read: Number },
  wide: {
    def: field.integer({ wide: true }),
    texts: ['0n', '5n', '10n'],
    operands: ['0n', '5n', '5', '10'],
    read: (value) => (value.endsWith('n') ? BigInt(value.slice(0, -1)) : Number(value)),
  },
  price: { def: field.decimal({ precision: 9, scale: 2 }), texts: prices, read: text },
  at: {
    def: field.instant(),
    texts: ['2026-12-24T10:00:00Z', '2026-12-24T10:00:00.0001Z', '2026-12-25T00:00:00Z'],
    read: instant,
  },
  day: { def: field.date(), texts: days, read: day },
  bytes: {
    def: field.binary(),
    texts: ['a', 'b'],
    read: (value) => new TextEncoder().encode(value),
  },
  topicId: { def: field.ref.own('note'), texts: ids, operands: anyCase, read: text },
  mail: {
    def: field
      .string()
      .personal({ queries: ['eq', 'prefix'], normalize: 'email', subject: 'owner' }),
    texts: ['ada@example.test', 'Ada@Example.test', 'bob@example.test'],
    ops: ['eq', 'ne', 'startsWith'],
    read: text,
  },
  seal: { def: field.secret(), texts: ['s'], read: text },
  tags: { def: field.set(field.string()), texts: words, read: text, many: true },
  counts: { def: field.list(field.integer()), texts: ['0', '5', '10'], read: Number, many: true },
  prices: {
    def: field.list(field.decimal({ precision: 9, scale: 2 })),
    texts: prices,
    read: text,
    many: true,
  },
  days: { def: field.set(field.date()), texts: days, read: day, many: true },
  topicIds: { def: field.list(field.ref.own('note')), texts: ids, read: text, many: true },
};

const deskBase = { id: 'desk', version: '2.0.0' } as const;
const note = defineEntity({
  prefix: 'note',
  dataSubject: 'owner',
  fields: Object.fromEntries(
    Object.entries(noteFields).map(([name, { def }]) => [
      name,
      (def as { optional(): object }).optional(),
    ]),
  ),
  relations: { replies: relation.many.own('note', { by: 'topicId', to: 'id' }) },
} as never);

const changes = {
  titleRename: defineVersionChange(
    deskBase as never,
    { since: '2.0.0', surface: [{ entity: note, field: 'title', renamedFrom: 'name' }] } as never,
  ),
  countAdded: defineVersionChange(
    deskBase as never,
    { since: '2.0.0', surface: [{ entity: note, field: 'count', addedRequired: true }] } as never,
  ),
};
/** The dates of the API versions of the desk: the older one calls `title` by `name` and has no `count`. */
const [older, newest] = ['2026-11-04', '2026-11-11'] as const;
const api = defineApiVersions({
  [older]: {},
  [newest]: { changes: Object.keys(changes).map((key) => `desk.${key}`) },
} as never);
const app = appOf([makeModule({ ...deskBase, entities: { note } }, { changes })], { api });
const registry = buildRegistry(app);
const surfaced = deriveSurface({ ...app, registry }, newest).surface.entities.find(
  ({ ref }) => ref === 'desk.note',
);
if (surfaced === undefined) throw new Error('the desk has no note');
/** The fields a row carries on the wire: a secret is written only. */
const shown = Object.entries(surfaced.fields).filter(([, { access }]) => access !== 'write');
const wire: FieldNode = {
  kind: 'shape',
  optional: false,
  access: 'read',
  fields: Object.fromEntries(shown),
};

/** The app of the comparison: its registry, its API versions and the wire form of a note. */
const desk = { api, registry, wire };

export { desk, newest, noteFields, older };
