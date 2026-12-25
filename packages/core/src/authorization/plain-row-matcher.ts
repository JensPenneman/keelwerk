import { evaluateCondition } from '../conditions/evaluate-condition.ts';
import type { EvaluateOptions } from '../conditions/evaluate-options.ts';
import type { RowMatcher } from './row-matcher.ts';

/**
 * A matcher for conditions without relation quantifiers (it throws on one). It prepares the operand
 * of each comparison once, for all rows it is asked about.
 */
export function plainRowMatcher(
  options: Omit<EvaluateOptions, 'matching' | 'operands'> = {},
): RowMatcher {
  const comparison = { ...options, operands: new WeakMap() };
  return (condition, row) => evaluateCondition(condition, row, comparison);
}
