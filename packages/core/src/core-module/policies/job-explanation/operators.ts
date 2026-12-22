import { defineRule } from '../../../dsl/define-rule.ts';
import { jobExplanation } from '../../actions/job-explanation.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.jobExplanation` is for operators only. */
export const operators: CoreLiteral['policies']['jobExplanation']['operators'] = defineRule(
  coreBase,
  jobExplanation,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators explain why a job waits.',
  },
);
