import { describe, expect, test } from 'vitest';
import { entityDescriptor, fieldDescriptor } from '../../test/authorization/fixtures.ts';
import type { Condition } from '../conditions/condition.ts';
import { evaluateCondition } from '../conditions/evaluate-condition.ts';
import { createRowMatcher } from './create-row-matcher.ts';
import { plainRowMatcher } from './plain-row-matcher.ts';

const rows = [{ code: 'a' }, { code: 'b' }, { code: null }, { code: 'C' }];

/** The options of a comparison in lower case, and every value they were asked to map. */
function lowerCase() {
  const mapped: unknown[] = [];
  const mapValue = (_field: string, value: unknown) => {
    mapped.push(value);
    return String(value).toLowerCase();
  };
  return { mapped, mapValue };
}

/** A list that counts how often its one entry is read. */
function counted(entry: unknown) {
  const reads = { count: 0 };
  const list = Object.defineProperty([entry], 0, {
    enumerable: true,
    get: () => {
      reads.count += 1;
      return entry;
    },
  });
  return { list, reads };
}

describe('a matcher prepares the operand of a comparison once, for all rows', () => {
  test.each([
    [
      { op: 'in', field: 'code', value: ['X', 'A', 'Y'] },
      ['X', 'A', 'Y'],
      [true, false, false, false],
    ],
    [{ op: 'nin', field: 'code', value: ['X', 'A'] }, ['X', 'A'], [false, true, true, true]],
    [{ op: 'eq', field: 'code', value: 'A' }, ['A'], [true, false, false, false]],
    [{ op: 'ne', field: 'code', value: 'A' }, ['A'], [false, true, true, true]],
    [{ op: 'lte', field: 'code', value: 'B' }, ['B'], [true, true, false, false]],
    [{ op: 'startsWith', field: 'code', value: 'A' }, ['A'], [true, false, false, false]],
    [{ op: 'contains', field: 'code', value: 'B' }, ['B'], [false, true, false, false]],
  ] satisfies readonly (readonly [Condition, readonly string[], readonly boolean[]])[])(
    '$op',
    (condition, operands, answers) => {
      const { mapped, mapValue } = lowerCase();
      const matches = plainRowMatcher({ mapValue });
      const nested: Condition = { op: 'and', conditions: [condition] };
      expect(rows.map((row) => matches(nested, row))).toEqual(answers);
      expect(mapped.filter((value) => operands.includes(String(value)))).toEqual(operands);
      expect(rows.map((row) => evaluateCondition(condition, row, { mapValue }))).toEqual(answers);
    },
  );

  test('two comparisons of one matcher keep their own operands, two matchers their own mapping', () => {
    const a: Condition = { op: 'eq', field: 'code', value: 'A' };
    const b: Condition = { op: 'eq', field: 'code', value: 'B' };
    const lower = plainRowMatcher(lowerCase());
    const plain = plainRowMatcher();
    expect(rows.map((row) => [lower(a, row), lower(b, row), plain(a, row)])).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, false],
      [false, false, false],
    ]);
  });

  test.each([
    ['in', false],
    ['nin', true],
  ] as const)('%s reads a value that is mapped to null as absent', (op, answer) => {
    const matches = plainRowMatcher({ mapValue: () => null });
    expect(matches({ op, field: 'code', value: ['a'] }, { code: 'a' })).toBe(answer);
  });

  test('the matcher of an entity reads a list once', async () => {
    const offer = entityDescriptor('shop.offer', { price: fieldDescriptor('decimal') });
    const { list, reads } = counted('10');
    const where: Condition = { op: 'in', field: 'price', value: list };
    const prices = [{ id: 'a', price: '10.00' }, { id: 'b', price: '7.50' }, { id: 'c' }];
    const matches = await createRowMatcher([where], prices, { entity: offer });
    const [first, ...others] = prices;
    expect(first && matches(where, first)).toBe(true);
    const once = reads.count;
    expect(others.map((row) => matches(where, row))).toEqual([false, false]);
    expect(reads.count).toBe(once);
  });
});
