import type { ControlStore } from '../control/control-store.ts';
import { findControlRows } from '../control/find-control-rows.ts';
import type { QueuePauseDocument } from '../core-module/queue-pause-document.ts';
import { errors } from '../errors/errors.ts';
import type { CommandRun, CommandRunner } from '../invoker/command-runner.ts';
import type { Clock } from '../kernel/clock.ts';
import { actorIdOf } from '../principals/actor-id-of.ts';
import type { ActorRef } from '../principals/actor-ref.ts';
import { answerCommandTwice } from './answer-command-twice.ts';

interface PauseInput {
  readonly queue: string;
  readonly namespace?: string | undefined;
  readonly scopeId?: string | undefined;
  readonly reason: string;
}

function actorOf(run: CommandRun): ActorRef {
  const { principal } = run.session;
  return {
    kind: principal.kind,
    id: actorIdOf(principal),
    via: principal.via,
  };
}

async function pause(
  store: ControlStore,
  clock: Clock,
  run: CommandRun,
): Promise<QueuePauseDocument> {
  const input = run.input as PauseInput;
  const namespace = input.namespace ?? null;
  if (namespace !== null && namespace !== store.namespace.id) {
    const known = await findControlRows(store, 'core.namespace', { id: namespace });
    if (known.length === 0)
      throw errors.not_found(`The deployment has no namespace "${namespace}".`);
  }
  const pausedBy = actorOf(run);
  const pausedAt = clock.now();
  await store.pauses.pause({
    namespaceId: namespace,
    queue: input.queue,
    scopeId: input.scopeId ?? null,
    pausedBy,
    reason: input.reason,
    pausedAt,
  });
  return {
    namespace,
    queue: input.queue,
    scopeId: input.scopeId ?? null,
    pausedBy,
    reason: input.reason,
    pausedAt: pausedAt.toString(),
  };
}

/**
 * The command runner with `core.pauseQueue` and `core.resumeQueue` answered by the runtime through
 * `answerCommandTwice`; every other command goes to `runner`. pause: `not_found` (core.not_found)
 * when `namespace` names neither `store.namespace.id` nor a `core.namespace` row
 * (`findControlRows(store, 'core.namespace', { id })`); then `store.pauses.pause` with
 * `pausedBy = { kind, id, via }` of `run.session.principal` (id null for a principal without one),
 * `pausedAt = clock.now()`; answers the `QueuePauseDocument`. resume: `store.pauses.resume(key)`,
 * answers `{ resumed }`. An absent namespace or scopeId is null.
 */
export function answerQueuePauses(
  runner: CommandRunner,
  store: ControlStore,
  clock: Clock,
): CommandRunner {
  return async (run) => {
    switch (run.action.ref) {
      case 'core.pauseQueue':
        return answerCommandTwice(runner, run, () => pause(store, clock, run));
      case 'core.resumeQueue':
        return answerCommandTwice(runner, run, async () => {
          const input = run.input as Omit<PauseInput, 'reason'>;
          const resumed = await store.pauses.resume({
            namespaceId: input.namespace ?? null,
            queue: input.queue,
            scopeId: input.scopeId ?? null,
          });
          return { resumed };
        });
      default:
        return runner(run);
    }
  };
}
