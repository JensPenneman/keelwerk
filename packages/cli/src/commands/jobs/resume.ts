import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs resume <queue> [--namespace <id>] [--scope <id>]`: calls core.resumeQueue. */
export const jobsResumeCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string],
  CliContext
>({
  docs: {
    brief: 'Resume a paused queue: remove the pause of exactly this queue, namespace and scope.',
    fullDescription: [
      'A pause stops takes: a job taken before the pause was read runs to its end. A pause is in',
      'force at the latest one sweep (about one second) after it is stored. A paused job keeps its',
      'place, its attempt count and its timers. Without a namespace the pause holds in every',
      'namespace, later ones included; without a scope id, for every scope. A scope id pauses the',
      "lanes of exactly that scope (a backend's id does not pause its tenants).",
      'Resume removes the pause of exactly the key given and answers whether there was one.',
    ].join('\n'),
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      namespace: textFlag('The namespace the pause was made for.', 'id'),
      scope: textFlag('The scope id the pause was made for.', 'id'),
    },
    positional: {
      kind: 'tuple',
      parameters: [{ brief: 'The queue name.', parse: String, placeholder: 'queue' }],
    },
  } as never,
  async func(this: CliContext, parsed, queue: string) {
    await runOperatorAction(this, parsed, 'core.resumeQueue', {
      queue,
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
      ...(typeof parsed.scope === 'string' && { scopeId: parsed.scope }),
    });
  },
});
