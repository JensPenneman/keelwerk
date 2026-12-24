import type { Command } from '@stricli/core';
import { buildCommand } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import type { FlagParameter } from '../../routes/flag-parameter.ts';
import { handleFailure } from '../../routes/handle-failure.ts';
import { scopeOutput } from '../../routes/scope-output.ts';
import { operatorFlags } from '../operator/operator-flags.ts';
import { runOperatorAction } from '../operator/run-operator-action.ts';

/** `consumers list [--parked]` (21.9): calls core.consumerList; the lease row of every consumer, or with --parked the parked streams. */
export const consumersListCommand: Command<CliContext> = buildCommand<
  Readonly<Record<string, unknown>>,
  [],
  CliContext
>({
  docs: {
    brief: 'List the consumers and their leases, or the parked streams.',
    fullDescription:
      'Lists one lease row per consumer and namespace: the owner id that holds it and when it runs out; a time in the past means that no process holds it. With --parked, lists the parked streams instead, each with the code of its last error. At most 1000 rows of each.',
  },
  parameters: {
    flags: {
      ...operatorFlags(),
      parked: {
        kind: 'boolean',
        brief: 'List the parked streams instead of the leases.',
        optional: true,
        withNegated: false,
      } as unknown as FlagParameter,
    },
  } as never,
  async func(this: CliContext, parsed) {
    const scoped = scopeOutput(this, parsed);
    try {
      await runOperatorAction(scoped, parsed, 'core.consumerList', {}, (value) => {
        const document = value as {
          readonly items: readonly unknown[];
          readonly parked: readonly unknown[];
          readonly truncated: boolean;
        };
        if (document.truncated) scoped.output.note('the list is cut at 1000 rows');
        return parsed.parked === true ? document.parked : document.items;
      });
    } catch (failure) {
      handleFailure(scoped, failure);
    }
  },
});
