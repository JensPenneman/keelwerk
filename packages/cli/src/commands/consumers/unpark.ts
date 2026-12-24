import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { usageFailure } from '../../context/usage-failure.ts';
import { handleFailure } from '../../routes/handle-failure.ts';
import { scopeOutput } from '../../routes/scope-output.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `consumers unpark <consumer> <stream-type> <stream-id> --namespace <id> --scope <id>`: calls core.unparkStream. */
export const consumersUnparkCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string, string, string],
  CliContext
>({
  docs: {
    brief: 'Replay a parked stream through its consumer.',
    fullDescription: [
      'The process the command reaches replays the stream only when it runs the consumer and',
      'holds its lease; another process answers not_found or unavailable. Copy the consumer,',
      'the stream type, the stream id, the namespace and the scope from consumers list --parked.',
      'A stream that is not parked answers null.',
    ].join('\n'),
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      namespace: textFlag('The namespace that holds the parked stream.', 'id'),
      scope: textFlag('The scope id of the parked stream.', 'id'),
    },
    positional: {
      kind: 'tuple',
      parameters: [
        { brief: 'The consumer id.', parse: String, placeholder: 'consumer' },
        { brief: 'The stream type.', parse: String, placeholder: 'stream-type' },
        { brief: 'The stream id.', parse: String, placeholder: 'stream-id' },
      ],
    },
  } as never,
  async func(this: CliContext, parsed, consumer: string, streamType: string, streamId: string) {
    if (typeof parsed.namespace !== 'string') {
      handleFailure(
        scopeOutput(this, parsed),
        usageFailure('--namespace is required: copy it from consumers list --parked.'),
      );
      return;
    }
    if (typeof parsed.scope !== 'string') {
      handleFailure(
        scopeOutput(this, parsed),
        usageFailure('--scope is required: copy it from consumers list --parked.'),
      );
      return;
    }
    await runOperatorAction(this, parsed, 'core.unparkStream', {
      consumer,
      namespace: parsed.namespace,
      scopeId: parsed.scope,
      streamType,
      streamId,
    });
  },
});
