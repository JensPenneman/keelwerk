import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs replay <id> [--namespace <id>]`: calls core.replayJob. */
export const jobsReplayCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string],
  CliContext
>({
  docs: {
    brief: 'Put a dead job back to work: its attempts start again.',
    fullDescription: [
      'Replay puts the dead job back in its queue with attempt 0 and its input, causation and',
      'lineage kept; its failure record is removed. It waits behind another job of its FIFO key',
      'that is not dead. Without a namespace every namespace is searched; a job id is unique',
      'in a namespace. The answer says whether a dead job with this id was found.',
    ].join('\n'),
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      namespace: textFlag('The namespace of the job.', 'id'),
    },
    positional: {
      kind: 'tuple',
      parameters: [{ brief: 'The job id.', parse: String, placeholder: 'id' }],
    },
  } as never,
  async func(this: CliContext, parsed, id: string) {
    await runOperatorAction(this, parsed, 'core.replayJob', {
      id,
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
    });
  },
});
