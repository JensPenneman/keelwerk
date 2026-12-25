import { describe, expect, test } from 'vitest';
import { fieldDescriptor } from '../../test/authorization/fixtures.ts';
import { exact } from '../fields/normalizers/exact.ts';
import { normalizedText } from './normalized-text.ts';

const normalizer = { id: 'exact', version: 1, normalize: exact };
const textOf = (value: unknown, constraints: { readonly scale?: number }) =>
  normalizedText({ ...fieldDescriptor('decimal'), constraints }, normalizer, value);

describe('the text a tag of a personal decimal is computed from', () => {
  test.each([
    ['10', '10.00'],
    ['10.', '10.00'],
    ['10.0', '10.00'],
    ['10.00', '10.00'],
    ['10.000', '10.00'],
    ['+10', '10.00'],
    ['010', '10.00'],
    ['.5', '0.50'],
    ['-1.5', '-1.50'],
    ['-0', '0.00'],
    ['0', '0.00'],
    ['10.001', '10.001'],
    ['12345678901234567890.1', '12345678901234567890.10'],
  ])('%s at scale 2 is %s', (value, text) => {
    expect(textOf(value, { scale: 2 })).toBe(text);
  });

  test('a decimal without a scale has no fraction, and a value that is no text has no tag', () => {
    expect(textOf('10.0', {})).toBe('10');
    expect(textOf(10, { scale: 2 })).toBeUndefined();
  });
});
