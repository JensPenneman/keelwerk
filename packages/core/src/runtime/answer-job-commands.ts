import type { CommandRun, CommandRunner } from '../invoker/command-runner.ts';
import type { JobReference } from '../jobs/job-reference.ts';
import type { Clock } from '../kernel/clock.ts';
import { discardedJobWireError } from '../worker/discarded-job-wire-error.ts';
import { failJobReceipt } from '../worker/fail-job-receipt.ts';
import { resolveJobReference } from '../worker/resolve-job-reference.ts';
import { actorOfRun } from './actor-of-run.ts';
import { answerCommandTwice } from './answer-command-twice.ts';
import type { Connected } from './connected.ts';
import { queueSources } from './queue-sources.ts';
import type { ServedApp } from './served-app.ts';

/**
 * Replays or discards the dead job `run.input` names, in one unit of its namespace and kept scope;
 * a discard fails the job's own receipt in that unit. False when the job is not kept, and when the
 * store holds no dead job of that id (the write is conditional on `dead`).
 */
async function settleDeadJob(
  sources: Parameters<typeof queueSources>[0],
  clock: Clock,
  run: CommandRun,
  act: 'replay' | 'discard',
): Promise<boolean> {
  const { source, record } = await resolveJobReference(
    await queueSources(sources),
    run.input as JobReference,
  );
  const kept = record?.kept ?? null;
  if (record === undefined || kept === null) return false;
  return source.handle.adapter.unit(source.namespace, kept.scope, async (unit) => {
    if (act === 'replay') return unit.jobs.replay(record.id);
    const discarded = await unit.jobs.discard(record.id, discardedJobWireError);
    const job = kept.run;
    if (discarded && 'action' in job && job.commandId !== undefined) {
      await failJobReceipt(
        unit,
        { registry: source.registry, writer: sources.connected.control.writer, now: clock.now() },
        { ...kept, action: job.action, commandId: job.commandId },
        { error: discardedJobWireError, actor: actorOfRun(run) },
      );
    }
    return discarded;
  });
}

/**
 * The command runner with `core.replayJob` and `core.discardJob` answered by the runtime through
 * `answerCommandTwice`; every other command goes to `runner`. Each call reads the namespaces anew
 * (`queueSources`) and names the job (`resolveJobReference`); no record or no kept row answers false.
 * Otherwise one unit of the job's namespace and kept scope: `replay(id)`; or `discard(id,
 * discardedJobWireError)` and, when it answered true and the job carries a command id,
 * `failJobReceipt` with the caller (`actorOfRun`) as actor.
 */
export function answerJobCommands(
  runner: CommandRunner,
  connected: Pick<Connected, 'control' | 'placementIds' | 'placements'>,
  apps: ReadonlyMap<string, ServedApp>,
  clock: Clock,
): CommandRunner {
  return async (run) => {
    switch (run.action.ref) {
      case 'core.replayJob':
        return answerCommandTwice(runner, run, async () => ({
          replayed: await settleDeadJob({ connected, apps }, clock, run, 'replay'),
        }));
      case 'core.discardJob':
        return answerCommandTwice(runner, run, async () => ({
          discarded: await settleDeadJob({ connected, apps }, clock, run, 'discard'),
        }));
      default:
        return runner(run);
    }
  };
}
