import { defineRule } from '../../../dsl/define-rule.ts';
import { pauseQueue } from '../../actions/pause-queue.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.pauseQueue` is for operators only. */
export const operators: CoreLiteral['policies']['pauseQueue']['operators'] = defineRule(
  coreBase,
  pauseQueue,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators pause queues.',
  },
);
