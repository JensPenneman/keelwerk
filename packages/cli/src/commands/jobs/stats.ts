import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';

/** `jobs stats [--queue] [--namespace] [--backend <id>]` (21.9): the statistics per queue and capability set of every namespace, dead letters included. */
export const jobsStatsCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [],
  CliContext
>({
  docs: { brief: 'Show the queue statistics, dead letters included.' },
  parameters: {
    flags: {
      ...operatorFlags(),
      queue: textFlag('Only this queue.', 'queue'),
      namespace: textFlag('Only this namespace id.', 'id'),
      backend: textFlag('Only this backend and its tenants.', 'id'),
    },
  } as never,
  async func(this: CliContext, parsed) {
    const input = {
      ...(typeof parsed.queue === 'string' && { queue: parsed.queue }),
      ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
      ...(typeof parsed.backend === 'string' && { backendId: parsed.backend }),
    };
    await runOperatorAction(
      this,
      parsed,
      'core.jobStats',
      input,
      (value) => (value as { readonly items: readonly unknown[] }).items,
    );
  },
});
