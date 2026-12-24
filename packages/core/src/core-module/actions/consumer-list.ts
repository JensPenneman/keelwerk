import { defineQuery } from '../../dsl/define-query.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { errors } from '../../errors/errors.ts';
import { coreBase } from '../base.ts';
import type { ConsumerListDocument } from '../consumer-list-document.ts';
import type { CoreLiteral } from '../core-type.ts';

/**
 * The `core.consumerList` query: the lease row of every consumer and the parked streams of every
 * namespace this process reaches, at most 1000 of each. Only operators may ask; the runtime
 * answers it, read is never reached.
 */
export const consumerList: CoreLiteral['actions']['consumerList'] = defineQuery(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  output: typedOutput<ConsumerListDocument>(),
  read: () => {
    throw errors.not_implemented('core.consumerList is answered by the runtime.');
  },
});
