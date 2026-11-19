import { defineCommand } from '../../dsl/define-command.ts';
import { subjectUuidPattern } from '../../encryption/subject-uuid-pattern.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';

/**
 * The `core.resumeQueue` command (S-121): removes the pause of exactly the given key (queue,
 * namespace, scope), and answers whether there was one. Only operators may run it. The runtime
 * answers it through its command runner (runtime/answer-queue-pauses.ts) once the pipeline has
 * authorised the call; decide is never reached.
 *
 * A pause stops takes: a job taken before the pause was read runs to its end. A pause is in
 * force at the latest one sweep (about one second) after it is stored. A paused job keeps its
 * place, its attempt count and its timers. Without a namespace the pause holds in every
 * namespace, later ones included; without a scope id, for every scope. A scope id pauses the
 * lanes of exactly that scope (a backend's id does not pause its tenants).
 */
export const resumeQueue: CoreLiteral['actions']['resumeQueue'] = defineCommand(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    queue: field.string({ minLength: 1, maxLength: 200 }),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
    scopeId: field.string({ pattern: subjectUuidPattern.source }).optional(),
  }),
  output: shape({ resumed: field.boolean() }),
  decide: () => {
    throw errors.not_implemented('core.resumeQueue is answered by the runtime.');
  },
});
