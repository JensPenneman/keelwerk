import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs discard <id> [--namespace <id>]`: calls core.discardJob. */
export const jobsDiscardCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string],
  CliContext
>({
  docs: {
    brief: 'Remove a dead job for good.',
    fullDescription: [
      'Discard removes the dead job; its failure record stays in the history. When the job',
      'carries a command receipt that is still accepted, the receipt fails as discarded.',
      'Without a namespace every namespace is searched; a job id is unique in a namespace.',
      'The answer says whether a dead job with this id was found: a second discard answers false.',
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
    await runOperatorAction(this, parsed, 'core.discardJob', {
      id,
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
    });
  },
});
