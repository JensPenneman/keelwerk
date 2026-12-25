import { parseDecimal } from './parse-decimal.ts';

/**
 * The one text of a decimal's value at a scale, as a column of that scale gives it: no plus sign, no
 * leading zeros, no negative zero, the fraction filled with zeros up to `scale` digits. Digits that
 * count beyond the scale stay. `undefined` when the text is no plain decimal.
 */
export function canonicalDecimal(text: string, scale: number): string | undefined {
  const parsed = parseDecimal(text);
  if (parsed === undefined) return undefined;
  const integer = parsed.integer === '' ? '0' : parsed.integer;
  const fraction = parsed.fraction.padEnd(scale, '0');
  const digits = fraction === '' ? integer : `${integer}.${fraction}`;
  return parsed.sign === -1 ? `-${digits}` : digits;
}
