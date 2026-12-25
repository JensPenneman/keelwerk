import { type ParsedDecimal, parseDecimal } from './parse-decimal.ts';

function compareMagnitude(a: ParsedDecimal, b: ParsedDecimal): number {
  if (a.integer.length !== b.integer.length) return a.integer.length - b.integer.length;
  if (a.integer !== b.integer) return a.integer < b.integer ? -1 : 1;
  if (a.fraction === b.fraction) return 0;
  return a.fraction < b.fraction ? -1 : 1;
}

/**
 * Orders two decimal strings by numeric value, as PostgreSQL `numeric` does: sign first, then the
 * length of the integer part without leading zeros, then the digits, with trailing zeros of the
 * fraction ignored. `undefined` when either text is not a plain decimal.
 */
export function compareDecimals(a: string, b: string): number | undefined {
  const left = parseDecimal(a);
  const right = parseDecimal(b);
  if (left === undefined || right === undefined) return undefined;
  if (left.sign !== right.sign) return left.sign < right.sign ? -1 : 1;
  if (left.sign === 0) return 0;
  const magnitude = compareMagnitude(left, right);
  return left.sign === 1 ? magnitude : -magnitude;
}
