import type { Condition } from '../conditions/condition.ts';
import type { FieldKind } from '../storage/field-kind.ts';
import { isAlways } from './is-always.ts';

type Mongo = Readonly<Record<string, unknown>>;

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function allOf(parts: readonly (Mongo | undefined)[]): Mongo[] | undefined {
  const done: Mongo[] = [];
  for (const part of parts) {
    if (part === undefined) return undefined;
    done.push(part);
  }
  return done;
}

/**
 * The kinds whose value a client's row carries as a rule writes it; every other kind has a wire text of
 * its own. A `personal` field is not among them: it compares by its normaliser, which a client lacks.
 */
const plainKinds: ReadonlySet<ExportKind | undefined> = new Set([
  undefined,
  'string',
  'text',
  'enum',
  'subject',
  'timeZone',
  'integer',
  'serial',
  'float',
  'boolean',
  'list',
  'set',
]);

/** Whether an operand (or every entry of a list of them) reads the same in the rule and in a client's row. */
function readsAlike(field: string, value: unknown, kindOf: FieldKindOf | undefined): boolean {
  const values: readonly unknown[] = Array.isArray(value) ? value : [value];
  return (
    field !== 'id' &&
    plainKinds.has(kindOf?.(field)) &&
    values.every((one) => typeof one !== 'bigint' && typeof one !== 'object')
  );
}

/** A relation quantifier node of a condition. */
export type RelationNode = Extract<Condition, { readonly relation: string }>;

/** The ids of the rows of the rule's entity that meet a relation quantifier; `undefined` when that set is unbounded. */
export type RelationReach = (node: RelationNode) => readonly string[] | undefined;

/** What the export reads of a field: its kind, or `personal` for a personal field of any kind. */
export type ExportKind = FieldKind | 'personal';

/** What the export reads of a field of the rule's entity; `undefined` when it is unknown or a path through a relation. */
export type FieldKindOf = (field: string) => ExportKind | undefined;

/**
 * The mongo-style form of a condition for CASL's matcher (section 8.7). A relation quantifier
 * becomes `id in <ids>` when `reach` answers it, and only in a positive position: under `not` it
 * is left to the server. `contains` is a membership test on a list or set field and a pattern on a
 * string field with a string operand; every other use is left to the server. `lt`, `lte`, `gt` and `gte`
 * are written for a number, beside a test that the field has a value; every other operand is left to
 * the server, whose order of stored values the wire text does not keep. An operand is written only
 * where a client's row carries the value in the same form (`readsAlike`), so none on a personal
 * field; without `kindOf` a text operand is written as it is. `undefined` means the condition cannot be written without data the
 * client lacks, so the rule is exported `serverOnly`.
 */
export function conditionToMongo(
  condition: Condition,
  reach: RelationReach | undefined,
  kindOf: FieldKindOf | undefined = undefined,
): Mongo | undefined {
  switch (condition.op) {
    case 'eq':
      return readsAlike(condition.field, condition.value, kindOf)
        ? { [condition.field]: condition.value }
        : undefined;
    case 'ne':
    case 'in':
    case 'nin':
      return readsAlike(condition.field, condition.value, kindOf)
        ? { [condition.field]: { [`$${condition.op}`]: condition.value } }
        : undefined;
    case 'lt':
    case 'lte':
    case 'gt':
    case 'gte':
      return typeof condition.value === 'number' &&
        readsAlike(condition.field, condition.value, kindOf)
        ? { [condition.field]: { [`$${condition.op}`]: condition.value, $ne: null } }
        : undefined;
    case 'contains': {
      const kind = kindOf?.(condition.field);
      if (kind === 'list' || kind === 'set') {
        return readsAlike(condition.field, condition.value, kindOf)
          ? { [condition.field]: condition.value }
          : undefined;
      }
      if ((kind === 'string' || kind === 'text') && typeof condition.value === 'string') {
        return { [condition.field]: { $regex: escaped(condition.value) } };
      }
      return undefined;
    }
    case 'startsWith':
      return typeof condition.value === 'string' &&
        readsAlike(condition.field, condition.value, kindOf)
        ? { [condition.field]: { $regex: `^${escaped(condition.value)}` } }
        : undefined;
    case 'isNull':
      return { [condition.field]: condition.value ? null : { $ne: null } };
    case 'and': {
      if (isAlways(condition)) return {};
      const parts = allOf(condition.conditions.map((one) => conditionToMongo(one, reach, kindOf)));
      return parts === undefined ? undefined : { $and: parts };
    }
    case 'or': {
      const parts = allOf(condition.conditions.map((one) => conditionToMongo(one, reach, kindOf)));
      return parts === undefined ? undefined : { $or: parts };
    }
    case 'not': {
      // A quantifier under `not` flips from "at least these ids" to "not these ids": never resolved here.
      const inner = conditionToMongo(condition.condition, undefined, kindOf);
      return inner === undefined ? undefined : { $nor: [inner] };
    }
    case 'never':
      return { $nor: [{}] };
    case 'some':
    case 'none':
    case 'every':
    case 'is': {
      const ids = reach?.(condition);
      return ids === undefined ? undefined : { id: { $in: [...ids] } };
    }
  }
}
