import { describe, expect, test } from 'vitest';
import type { CliContext } from '../src/context/cli-context.ts';
import { valueParsers } from '../src/routes/value-parsers.ts';

const wideInteger = (input: string) => valueParsers.wideInteger.call({} as CliContext, input);

describe('the wide integer parser', () => {
  test.each(['', '  ', '0x1f', '0o7', '0b1', '1.5'])('rejects "%s"', (input) => {
    expect(() => wideInteger(input)).toThrow('is not an integer');
  });

  test('accepts a sign and any length of digits, unchanged', () => {
    expect(wideInteger('-12')).toBe('-12');
    expect(wideInteger('123456789012345678901234567890')).toBe('123456789012345678901234567890');
  });
});
