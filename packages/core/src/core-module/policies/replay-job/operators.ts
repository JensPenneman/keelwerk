import { defineRule } from '../../../dsl/define-rule.ts';
import { replayJob } from '../../actions/replay-job.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.replayJob` is for operators only. */
export const operators: CoreLiteral['policies']['replayJob']['operators'] = defineRule(
  coreBase,
  replayJob,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators replay dead letters.',
  },
);
