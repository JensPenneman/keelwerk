import { defineRule } from '../../../dsl/define-rule.ts';
import { unparkStream } from '../../actions/unpark-stream.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.unparkStream` is for operators only. */
export const operators: CoreLiteral['policies']['unparkStream']['operators'] = defineRule(
  coreBase,
  unparkStream,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators unpark parked streams.',
  },
);
