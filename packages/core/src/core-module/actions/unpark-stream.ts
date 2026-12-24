import { defineCommand } from '../../dsl/define-command.ts';
import { typedOutput } from '../../dsl/typed-output.ts';
import { subjectUuidPattern } from '../../encryption/subject-uuid-pattern.ts';
import { errors } from '../../errors/errors.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import { coreBase } from '../base.ts';
import type { CoreLiteral } from '../core-type.ts';
import type { UnparkStreamDocument } from '../unpark-stream-document.ts';

/**
 * The `core.unparkStream` command: replays one parked stream through the consumers worker of the
 * process the call reaches, and answers the position the replay began at. Only operators may run
 * it. The runtime answers it once the pipeline has authorised the call; decide is never reached.
 */
export const unparkStream: CoreLiteral['actions']['unparkStream'] = defineCommand(coreBase, {
  scope: 'deployment',
  principal: 'operator',
  input: shape({
    consumer: field.string({ minLength: 1, maxLength: 200 }),
    namespace: field.string({ minLength: 1, maxLength: 200 }),
    scopeId: field.string({ pattern: subjectUuidPattern.source }),
    streamType: field.string({ minLength: 1, maxLength: 200 }),
    streamId: field.string({ pattern: subjectUuidPattern.source }),
  }),
  output: typedOutput<UnparkStreamDocument>(),
  decide: () => {
    throw errors.not_implemented('core.unparkStream is answered by the runtime.');
  },
});
