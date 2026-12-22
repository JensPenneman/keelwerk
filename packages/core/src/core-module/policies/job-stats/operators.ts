import { defineRule } from '../../../dsl/define-rule.ts';
import { jobStats } from '../../actions/job-stats.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.jobStats` is for operators only. */
export const operators: CoreLiteral['policies']['jobStats']['operators'] = defineRule(
  coreBase,
  jobStats,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators read the queue statistics.',
  },
);
