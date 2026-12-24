import type { ParkedStreamReference } from '../core-module/parked-stream-reference.ts';
import { errors } from '../errors/errors.ts';
import { isKeelwerkError } from '../errors/is-keelwerk-error.ts';
import type { EventWorker } from '../events/event-worker.ts';
import type { CommandRunner } from '../invoker/command-runner.ts';
import { answerCommandTwice } from './answer-command-twice.ts';

/**
 * The command runner with `core.unparkStream` answered through `answerCommandTwice`; every other
 * command goes to `runner`. The workers with `unpark` are asked in order; a `core.not_found` passes to
 * the next, and the last one is thrown. No worker with `unpark`: `unavailable`.
 */
export function answerConsumerCommands(
  runner: CommandRunner,
  workers: readonly EventWorker[],
): CommandRunner {
  return async (run) => {
    if (run.action.ref !== 'core.unparkStream') return runner(run);
    return answerCommandTwice(runner, run, async () => {
      const input = run.input as ParkedStreamReference;
      const stream = { type: input.streamType, id: input.streamId };
      let notFound: unknown;
      for (const worker of workers) {
        if (worker.unpark === undefined) continue;
        try {
          const position = await worker.unpark(
            input.consumer,
            input.namespace,
            input.scopeId,
            stream,
          );
          return { replayedFrom: position === null ? null : String(position) };
        } catch (error) {
          if (!isKeelwerkError(error) || error.code !== 'core.not_found') throw error;
          notFound = error;
        }
      }
      throw (
        notFound ??
        errors.unavailable(
          'This process runs no consumers: send the command to a process that runs the consumers worker.',
        )
      );
    });
  };
}
