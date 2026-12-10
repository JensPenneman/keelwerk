import { expect, test } from 'vitest';
import { memoryValueKey } from '../src/memory/memory-value-key.ts';

test('an integer number past 2^53 keys as the digits of its bigint, so both are one key', () => {
  expect(memoryValueKey(1e21)).toBe(memoryValueKey(10n ** 21n));
  expect(memoryValueKey(1e21)).toBe('i:1000000000000000000000');
});

test('a number that is not an integer keys as a float', () => {
  expect(memoryValueKey(1.5)).toBe('f:1.5');
});
