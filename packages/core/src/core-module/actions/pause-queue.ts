import { defineCommand } from '../../dsl/define-command.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { subjectUuidPattern } from '../../encryption/subject-uuid-pattern.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { QueuePauseDocument } from '../queue-pause-document.ts';

/**
 * The `core.pauseQueue` command (S-121): pauses a queue for a namespace or for the whole
 * deployment, for one scope or for every scope. Only operators may run it. The runtime answers it
 * through its command runner (runtime/answer-queue-pauses.ts) once the pipeline has authorised the
 * call; decide is never reached.
 *
 * A pause stops takes: a job taken before the pause was read runs to its end. A pause is in
 * force at the latest one sweep (about one second) after it is stored. A paused job keeps its
 * place, its attempt count and its timers. Without a namespace the pause holds in every
 * namespace, later ones included; without a scope id, for every scope. A scope id pauses the
 * lanes of exactly that scope (a backend's id does not pause its tenants).
 */
export const pauseQueue: CoreLiteral['actions']['pauseQueue'] = defineCommand(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    queue: field.string({ minLength: 1, maxLength: 200 }),
    namespace: field.string({ minLength: 1, maxLength: 200 }).optional(),
    scopeId: field.string({ pattern: subjectUuidPattern.source }).optional(),
    reason: field.string({ minLength: 1, maxLength: 500 }),
  }),
  output: typedOutput<QueuePauseDocument>(),
  decide: () => {
    throw errors.not_implemented('core.pauseQueue is answered by the runtime.');
  },
});
