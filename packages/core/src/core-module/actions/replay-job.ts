import { defineCommand } from '../../dsl/define-command.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import { jobIdPattern } from '../job-id-pattern.ts';

/**
 * The `core.replayJob` command (9.5.4, S-121): puts a dead job back to work, named by its `id` and,
 * because ids repeat across namespaces, by its `namespace`; without one the id must be held by
 * exactly one namespace. Answers whether there was a dead job to replay. Only operators may run
 * it. The runtime answers it once the pipeline has authorised the call; decide is never reached.
 */
export const replayJob: CoreLiteral['actions']['replayJob'] = defineCommand(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    id: field.string({ minLength: 1, maxLength: 19, pattern: jobIdPattern }),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
  }),
  output: shape({ replayed: field.boolean() }),
  decide: () => {
    throw errors.not_implemented('core.replayJob is answered by the runtime.');
  },
});
