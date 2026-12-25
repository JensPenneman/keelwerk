import type { CaslRule } from '../../src/authorization/casl-rule.ts';

type Row = Readonly<Record<string, unknown>>;

function compares(op: string, value: unknown, operand: unknown): boolean {
  switch (op) {
    case '$ne':
      return !matchesValue(value, operand);
    case '$in':
      return (operand as readonly unknown[]).some((one) => matchesValue(value, one));
    case '$nin':
      return !(operand as readonly unknown[]).some((one) => matchesValue(value, one));
    case '$regex':
      return typeof value === 'string' && new RegExp(operand as string).test(value);
    case '$lt':
      return typeof value === 'number' && value < (operand as number);
    case '$lte':
      return typeof value === 'number' && value <= (operand as number);
    case '$gt':
      return typeof value === 'number' && value > (operand as number);
    case '$gte':
      return typeof value === 'number' && value >= (operand as number);
    default:
      throw new Error(`The export wrote ${op}, which this matcher does not read.`);
  }
}

/** Equality as CASL's matcher reads it: a missing member is null, an array matches by an item. */
function matchesValue(value: unknown, operand: unknown): boolean {
  if (operand === null) return value === undefined || value === null;
  return Array.isArray(value) ? value.includes(operand) : value === operand;
}

/** The part of CASL's mongo matcher the export writes for: any other operator throws. */
function matchesConditions(conditions: Row, row: Row): boolean {
  return Object.entries(conditions).every(([key, operand]) => {
    const parts = () => (operand as readonly Row[]).map((part) => matchesConditions(part, row));
    if (key === '$and') return !parts().includes(false);
    if (key === '$or') {
      if ((operand as readonly Row[]).length === 0)
        throw new Error('"or" expects to have at least one element in array');
      return parts().includes(true);
    }
    if (key === '$nor') return !parts().includes(true);
    if (typeof operand !== 'object' || operand === null) return matchesValue(row[key], operand);
    return Object.entries(operand).every(([op, value]) => compares(op, row[key], value));
  });
}

/** The fields a condition reads. */
function fieldsOf(conditions: Row): readonly string[] {
  return Object.entries(conditions).flatMap(([key, value]) =>
    key.startsWith('$') ? (value as readonly Row[]).flatMap(fieldsOf) : [key],
  );
}

/** What a client asks: may the caller do `action` to `row` (or to its `field`)? */
export interface ClientQuestion {
  readonly action: string;
  readonly reads: boolean;
  readonly subject: string;
  /** The row as the wire carries it. */
  readonly row: Row;
  readonly field: string | undefined;
}

/**
 * How a client answers from the exported rules (section 8.7), as CASL does: the last rule that names
 * the action, the subject and the field and whose conditions match decides. It asks the server where a
 * `serverOnly` rule names the action, or where a condition reads a field the row lists in `$masked`.
 */
export function clientAnswer(
  rules: readonly CaslRule[],
  { action, reads, subject, row, field }: ClientQuestion,
): 'yes' | 'no' | 'asks' {
  if (rules.some((rule) => rule.fields?.length === 0))
    throw new Error('The `rawRule.fields` array cannot be empty.');
  const naming = rules.filter(
    (rule) =>
      (rule.subject === 'all' || rule.subject === subject) &&
      (rule.action.includes('manage') ||
        rule.action.includes(action) ||
        (reads && rule.action.includes('read'))),
  );
  if (naming.some((rule) => rule.serverOnly === true)) return 'asks';
  const masked = (row.$masked ?? []) as readonly string[];
  if (
    naming.some(({ conditions = {} }) => fieldsOf(conditions).some((one) => masked.includes(one)))
  )
    return 'asks';
  const last = naming.findLast(({ conditions, fields, inverted }) => {
    if (fields !== undefined && (field === undefined ? inverted : !fields.includes(field)))
      return false;
    return conditions === undefined || matchesConditions(conditions, row);
  });
  return last !== undefined && last.inverted !== true ? 'yes' : 'no';
}
