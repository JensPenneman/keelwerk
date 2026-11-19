import { defineRule } from '../../../dsl/define-rule.ts';
import { resumeQueue } from '../../actions/resume-queue.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.resumeQueue` is for operators only. */
export const operators: CoreLiteral['policies']['resumeQueue']['operators'] = defineRule(
  coreBase,
  resumeQueue,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators resume queues.',
  },
);
