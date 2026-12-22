import { defineRule } from '../../../dsl/define-rule.ts';
import { jobList } from '../../actions/job-list.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.jobList` is for operators only. */
export const operators: CoreLiteral['policies']['jobList']['operators'] = defineRule(
  coreBase,
  jobList,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators list jobs.',
  },
);
