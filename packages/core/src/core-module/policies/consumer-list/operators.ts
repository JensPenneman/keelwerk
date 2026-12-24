import { defineRule } from '../../../dsl/define-rule.ts';
import { consumerList } from '../../actions/consumer-list.ts';
import { coreBase } from '../../base.ts';
import type { CoreLiteral } from '../../core-type.ts';

/** `core.consumerList` is for operators only. */
export const operators: CoreLiteral['policies']['consumerList']['operators'] = defineRule(
  coreBase,
  consumerList,
  {
    effect: 'allow',
    principal: 'operator',
    reason: 'Operators list consumers and parked streams.',
  },
);
