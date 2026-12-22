import { defineQuery } from '../../dsl/define-query.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { JobListDocument } from '../job-list-document.ts';

/**
 * The `core.jobList` query (21.9, 16.9.7): the jobs the queues keep, in one state (default `dead`:
 * the dead letters), at most `limit` (default 100, at most 1000), optionally of one queue or one
 * namespace. No document carries a job's input. The runtime answers it; only operators may ask.
 */
export const jobList: CoreLiteral['actions']['jobList'] = defineQuery(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    queue: field.string({ minLength: 1, maxLength: 200 }).optional(),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
    state: field.enum(['scheduled', 'available', 'waiting', 'running', 'dead']).optional(),
    limit: field.integer({ min: 1, max: 1000 }).optional(),
  }),
  output: typedOutput<JobListDocument>(),
  read: () => {
    throw errors.not_implemented('core.jobList is answered by the runtime.');
  },
});
