import { defineQuery } from '../../dsl/define-query.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { subjectUuidPattern } from '../../encryption/subject-uuid-pattern.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { JobStatsDocument } from '../job-stats-document.ts';

/**
 * The `core.jobStats` query (21.9): the statistics per queue and capability set of every
 * namespace, dead letters included, optionally of one queue, one namespace or one backend with its
 * tenants. The runtime answers it; only operators may ask.
 */
export const jobStats: CoreLiteral['actions']['jobStats'] = defineQuery(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    queue: field.string({ minLength: 1, maxLength: 200 }).optional(),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
    backendId: field.string({ pattern: subjectUuidPattern.source }).optional(),
  }),
  output: typedOutput<JobStatsDocument>(),
  read: () => {
    throw errors.not_implemented('core.jobStats is answered by the runtime.');
  },
});
