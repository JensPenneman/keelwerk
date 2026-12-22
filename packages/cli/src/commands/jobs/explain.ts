import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs explain <id> [--namespace <id>]` (9.5.1, 21.9): why one job waits. Job ids repeat across namespaces: name the namespace when more than one holds the id. */
export const jobsExplainCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string],
  CliContext
>({
  docs: {
    brief: 'Explain why a job waits.',
    fullDescription:
      'Without --namespace the id must be held by exactly one namespace; otherwise the command is refused and names the namespaces that hold it.',
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      namespace: textFlag('The namespace id that holds the job.', 'id'),
    },
    positional: {
      kind: 'tuple',
      parameters: [{ brief: 'The job id.', parse: String, placeholder: 'id' }],
    },
  } as never,
  async func(this: CliContext, parsed, id: string) {
    await runOperatorAction(this, parsed, 'core.jobExplanation', {
      id,
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
    });
  },
});
