import { defineQuery } from '../../dsl/define-query.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { JobLanesDocument } from '../job-lanes-document.ts';

/**
 * The `core.jobLanes` query (21.9): the busiest lanes of every namespace (default 20, at most
 * 1000), optionally of one queue or one namespace. The runtime answers it; only operators may ask.
 */
export const jobLanes: CoreLiteral['actions']['jobLanes'] = defineQuery(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    queue: field.string({ minLength: 1, maxLength: 200 }).optional(),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
    limit: field.integer({ min: 1, max: 1000 }).optional(),
  }),
  output: typedOutput<JobLanesDocument>(),
  read: () => {
    throw errors.not_implemented('core.jobLanes is answered by the runtime.');
  },
});
