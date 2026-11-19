import type { CommandResult, CommandRun, CommandRunner } from '../invoker/command-runner.ts';

/** What the first pass's handler throws: the first pass found no receipt for the command id (its unit is rolled back). */
const claimed = new Error('no receipt answers the command id');

function withHandler(run: CommandRun, handler: CommandRun['action']['handler']): CommandRun {
  return { ...run, action: { ...run.action, handler } };
}

/**
 * A command the runtime answers between two passes of `runner`: without a command id,
 * `{ output: await answer() }`. Otherwise the first pass runs with a handler that throws a private
 * marker and is rolled back; a receipt answers it (replay, or `core.idempotency_mismatch` thrown)
 * and `answer` never runs. Only when the marker comes back, `answer()` runs and the second pass
 * keeps its output in the receipt with a handler that emits no events. Errors of `answer`
 * propagate; no receipt was written.
 */
export async function answerCommandTwice(
  runner: CommandRunner,
  run: CommandRun,
  answer: () => Promise<unknown>,
): Promise<CommandResult> {
  if (run.invocation.commandId === undefined) return { output: await answer() };
  try {
    return await runner(
      withHandler(run, () => {
        throw claimed;
      }),
    );
  } catch (error) {
    if (error !== claimed) throw error;
  }
  const output = await answer();
  return runner(withHandler(run, () => ({ events: [], result: output })));
}
