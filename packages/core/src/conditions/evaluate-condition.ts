import type { FieldKind } from '../storage/field-kind.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import { canonicalDecimal } from './canonical-decimal.ts';
import { compareCodePoints } from './compare-code-points.ts';
import { compareDecimals } from './compare-decimals.ts';
import type { Condition } from './condition.ts';
import type { EvaluateOptions } from './evaluate-options.ts';

function isAbsent(value: unknown): value is null | undefined {
  return value === null || value === undefined;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** A value as equality reads it: a plain decimal in its one canonical text, every other value as it is. */
function equalityKey(value: unknown, kind: FieldKind | undefined): unknown {
  if (kind !== 'decimal' || typeof value !== 'string') return value;
  return canonicalDecimal(value, 0) ?? value;
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b || typeof a === 'string') return a === b;
  if (a instanceof Uint8Array && b instanceof Uint8Array) return sameBytes(a, b);
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (typeof a === 'bigint' && typeof b === 'number') return Number.isInteger(b) && a === BigInt(b);
  if (typeof a === 'number' && typeof b === 'bigint') return valuesEqual(b, a);
  if (
    typeof a === 'object' &&
    a !== null &&
    typeof b === 'object' &&
    b !== null &&
    a.constructor === b.constructor &&
    'equals' in a &&
    typeof a.equals === 'function'
  ) {
    return a.equals(b) === true;
  }
  return false;
}

/** Negative, zero or positive; `undefined` when the two values have no order. */
function order(a: unknown, b: unknown, kind?: FieldKind): number | undefined {
  if (kind === 'decimal' && typeof a === 'string' && typeof b === 'string') {
    const sign = compareDecimals(a, b);
    if (sign !== undefined) return sign;
  }
  if (typeof a === 'string' && typeof b === 'string') return compareCodePoints(a, b);
  if (
    (typeof a === 'number' || typeof a === 'bigint') &&
    (typeof b === 'number' || typeof b === 'bigint')
  ) {
    if (a < b) return -1;
    if (a > b) return 1;
    return a <= b && a >= b ? 0 : undefined;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (a instanceof Temporal.Instant && b instanceof Temporal.Instant) {
    return Temporal.Instant.compare(a, b);
  }
  if (a instanceof Temporal.PlainDate && b instanceof Temporal.PlainDate) {
    return Temporal.PlainDate.compare(a, b);
  }
  return undefined;
}

type Comparison = Extract<Condition, { readonly field: string; readonly op: string }>;

/** The keys of an `in` or `nin` list; `null` when an entry is absent, so the comparison is false. */
function listKeys(
  condition: Comparison,
  keyOf: (value: unknown) => unknown,
): readonly unknown[] | null {
  if (!Array.isArray(condition.value)) {
    throw new TypeError(`the ${condition.op} operand must be an array`);
  }
  return condition.value.some(isAbsent) ? null : condition.value.map(keyOf);
}

/** The operand of a condition as `make` prepares it: made once per map of `options.operands`. */
function prepared<T>(options: EvaluateOptions, condition: Condition, make: () => T): T {
  const kept = options.operands?.get(condition) as T | undefined;
  if (kept !== undefined) return kept;
  const made = make();
  options.operands?.set(condition, made);
  return made;
}

function containsElement(
  stored: unknown,
  needle: unknown,
  mapElement: (value: unknown) => unknown,
): boolean {
  if (typeof stored === 'string') return typeof needle === 'string' && stored.includes(needle);
  if (Array.isArray(stored) || stored instanceof Set) {
    for (const element of stored) if (valuesEqual(mapElement(element), needle)) return true;
  }
  return false;
}

function compare(condition: Comparison, row: StorageRow, options: EvaluateOptions): boolean {
  const { field, op } = condition;
  const raw = Object.hasOwn(row, field) ? row[field] : undefined;
  if (op === 'isNull') {
    if (typeof condition.value !== 'boolean')
      throw new TypeError('the isNull operand must be a boolean');
    return isAbsent(raw) === condition.value;
  }
  const kind = options.kindOf?.(field);
  const map = (value: unknown): unknown =>
    isAbsent(value) || options.mapValue === undefined ? value : options.mapValue(field, value);
  const keyOf = (value: unknown): unknown => equalityKey(map(value), kind);

  if (op === 'in' || op === 'nin') {
    const keys = prepared(options, condition, () => listKeys(condition, keyOf));
    if (keys === null) return false;
    const stored = keyOf(raw);
    if (isAbsent(stored)) return op === 'nin';
    return keys.some((key) => valuesEqual(stored, key)) === (op === 'in');
  }
  if (op === 'eq' || op === 'ne') {
    const key = prepared(options, condition, () => keyOf(condition.value));
    if (isAbsent(key)) return false;
    if (isAbsent(raw)) return op === 'ne';
    return valuesEqual(keyOf(raw), key) === (op === 'eq');
  }

  const operand = prepared(options, condition, () => map(condition.value));
  if (isAbsent(operand)) return false;
  const elementwise = op === 'contains' && (Array.isArray(raw) || raw instanceof Set);
  const stored = elementwise ? raw : map(raw);
  switch (op) {
    case 'contains':
      return containsElement(stored, operand, map);
    case 'startsWith':
      return (
        typeof stored === 'string' && typeof operand === 'string' && stored.startsWith(operand)
      );
    default: {
      if (isAbsent(stored)) return false;
      const sign = order(stored, operand, kind);
      if (sign === undefined) return false;
      if (op === 'lt') return sign < 0;
      if (op === 'lte') return sign <= 0;
      if (op === 'gt') return sign > 0;
      return sign >= 0;
    }
  }
}

/**
 * Evaluates a condition against one row with the semantics of section 14.3.4: two-valued logic,
 * null-safe `ne` and `nin`, code-point string order, membership for `contains` on strings, sets
 * and lists. It is the oracle every adapter's compiled filter is compared with.
 */
export function evaluateCondition(
  condition: Condition,
  row: StorageRow,
  options: EvaluateOptions = {},
): boolean {
  switch (condition.op) {
    case 'never':
      return false;
    case 'and':
      return condition.conditions.every((inner) => evaluateCondition(inner, row, options));
    case 'or':
      return condition.conditions.some((inner) => evaluateCondition(inner, row, options));
    case 'not':
      return !evaluateCondition(condition.condition, row, options);
    case 'some':
    case 'none':
    case 'every':
    case 'is': {
      if (options.matching === undefined) {
        throw new TypeError(
          `a ${condition.op} on "${condition.relation}" needs a matching callback`,
        );
      }
      return options.matching(condition, row);
    }
    default:
      return compare(condition, row, options);
  }
}
