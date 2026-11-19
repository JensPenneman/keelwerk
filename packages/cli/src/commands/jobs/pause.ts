import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { usageFailure } from '../../context/usage-failure.ts';
import { handleFailure } from '../../routes/handle-failure.ts';
import { scopeOutput } from '../../routes/scope-output.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs pause <queue> --reason <text> [--namespace <id>] [--scope <id>]`: calls core.pauseQueue. */
export const jobsPauseCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [string],
  CliContext
>({
  docs: {
    brief: 'Pause a queue: nothing is taken from it until it is resumed.',
    fullDescription: [
      'A pause stops takes: a job taken before the pause was read runs to its end. A pause is in',
      'force at the latest one sweep (about one second) after it is stored. A paused job keeps its',
      'place, its attempt count and its timers. Without a namespace the pause holds in every',
      'namespace, later ones included; without a scope id, for every scope. A scope id pauses the',
      "lanes of exactly that scope (a backend's id does not pause its tenants).",
    ].join('\n'),
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      reason: textFlag('Why the queue is paused; kept with the pause.', 'text'),
      namespace: textFlag('Pause the queue in this namespace only.', 'id'),
      scope: textFlag('Pause the lanes of this scope id only.', 'id'),
    },
    positional: {
      kind: 'tuple',
      parameters: [{ brief: 'The queue name.', parse: String, placeholder: 'queue' }],
    },
  } as never,
  async func(this: CliContext, parsed, queue: string) {
    if (typeof parsed.reason !== 'string' || parsed.reason.trim() === '') {
      handleFailure(scopeOutput(this, parsed), usageFailure('--reason is required: say why.'));
      return;
    }
    await runOperatorAction(this, parsed, 'core.pauseQueue', {
      queue,
      reason: parsed.reason,
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
      ...(typeof parsed.scope === 'string' && { scopeId: parsed.scope }),
    });
  },
});
