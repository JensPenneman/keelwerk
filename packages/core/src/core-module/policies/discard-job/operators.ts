import { defineRule } from '../../../dsl/define-rule.ts';
import { discardJob } from '../../actions/discard-job.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.discardJob` is for operators only. */
export const operators: CoreLiteral['policies']['discardJob']['operators'] = defineRule(
  coreBase,
  discardJob,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators discard dead letters.',
  },
);
