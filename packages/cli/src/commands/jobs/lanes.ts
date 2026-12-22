import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { handleFailure } from '../../routes/handle-failure.ts';
import { scopeOutput } from '../../routes/scope-output.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';
import { jobLimitOf } from './job-limit-of.ts';

/** `jobs lanes [--queue] [--namespace] [--limit]` (21.9): the busiest lanes of every namespace. */
export const jobsLanesCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [],
  CliContext
>({
  docs: { brief: 'Show the busiest lanes.' },
  parameters: {
    flags: {
      ...operatorFlags(),
      queue: textFlag('Only this queue.', 'queue'),
      namespace: textFlag('Only this namespace id.', 'id'),
      limit: textFlag('How many lanes; default 20, at most 1000.', 'number'),
    },
  } as never,
  async func(this: CliContext, parsed) {
    const scoped = scopeOutput(this, parsed);
    try {
      const limit = jobLimitOf(parsed);
      const input = {
        ...(typeof parsed.queue === 'string' && { queue: parsed.queue }),
        ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
        ...(limit !== undefined && { limit }),
      };
      await runOperatorAction(scoped, parsed, 'core.jobLanes', input, (value) => {
        const document = value as {
          readonly items: readonly unknown[];
          readonly truncated: boolean;
        };
        if (document.truncated) scoped.output.note(`the list is cut at ${limit ?? 20} rows`);
        return document.items;
      });
    } catch (failure) {
      handleFailure(scoped, failure);
    }
  },
});
