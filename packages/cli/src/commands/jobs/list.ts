import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import { handleFailure } from '../../routes/handle-failure.ts';
import { scopeOutput } from '../../routes/scope-output.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';
import { textFlag } from '../operator/text-flag.ts';
import { jobLimitOf } from './job-limit-of.ts';

/** `jobs list [--queue] [--namespace] [--state] [--limit]` (21.9): the jobs the queues keep, the dead letters unless a state is named. */
export const jobsListCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [],
  CliContext
>({
  docs: {
    brief: 'List the dead letters, or the jobs in another state.',
    fullDescription:
      'Lists dead letters by default. A job is named by its id and its namespace: copy both columns. No input of a job is shown.',
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      queue: textFlag('Only this queue.', 'queue'),
      namespace: textFlag('Only this namespace id.', 'id'),
      state: textFlag(
        'The state: scheduled, available, waiting, running or dead; default dead.',
        'state',
      ),
      limit: textFlag('How many jobs; default 100, at most 1000.', 'number'),
    },
  } as never,
  async func(this: CliContext, parsed) {
    const scoped = scopeOutput(this, parsed);
    try {
      const limit = jobLimitOf(parsed);
      const input = {
        ...(typeof parsed.queue === 'string' && { queue: parsed.queue }),
        ...(typeof parsed.namespace === 'string' && { namespace: parsed.namespace }),
        ...(typeof parsed.state === 'string' && { state: parsed.state }),
        ...(limit !== undefined && { limit }),
      };
      await runOperatorAction(scoped, parsed, 'core.jobList', input, (value) => {
        const document = value as {
          readonly items: readonly unknown[];
          readonly truncated: boolean;
        };
        if (document.truncated) scoped.output.note(`the list is cut at ${limit ?? 100} rows`);
        return document.items;
      });
    } catch (failure) {
      handleFailure(scoped, failure);
    }
  },
});
