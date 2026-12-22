import { defineRule } from '../../../dsl/define-rule.ts';
import { jobLanes } from '../../actions/job-lanes.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.jobLanes` is for operators only. */
export const operators: CoreLiteral['policies']['jobLanes']['operators'] = defineRule(
  coreBase,
  jobLanes,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators read the busiest lanes.',
  },
);
