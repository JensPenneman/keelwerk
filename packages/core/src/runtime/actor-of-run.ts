import type { CommandRun } from '../invoker/command-runner.ts';
import { actorIdOf } from '../principals/actor-id-of.ts';
import type { ActorRef } from '../principals/actor-ref.ts';

/** The actor of a command run: `{ kind, id, via }` of its session's principal (id null for a principal without one). */
export function actorOfRun(run: CommandRun): ActorRef {
  const { principal } = run.session;
  return {
    kind: principal.kind,
    id: actorIdOf(principal),
    via: principal.via,
  };
}
