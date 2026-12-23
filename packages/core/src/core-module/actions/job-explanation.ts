import { defineQuery } from '../../dsl/define-query.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { JobExplanationDocument } from '../job-explanation-document.ts';
import { jobIdPattern } from '../job-id-pattern.ts';

/**
 * The `core.jobExplanation` query (9.5.1, S-121): why one job waits. The job is named by its
 * `id` and, because ids repeat across namespaces, by its `namespace`; without one the id must be
 * held by exactly one namespace. The runtime answers it; only operators may ask.
 */
export const jobExplanation: CoreLiteral['actions']['jobExplanation'] = defineQuery(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    id: field.string({ minLength: 1, maxLength: 19, pattern: jobIdPattern }),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
  }),
  output: typedOutput<JobExplanationDocument>(),
  read: () => {
    throw errors.not_implemented('core.jobExplanation is answered by the runtime.');
  },
});
