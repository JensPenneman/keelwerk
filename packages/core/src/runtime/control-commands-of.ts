import type { EventWorker } from '../events/event-worker.ts';
import type { CommandRunner } from '../invoker/command-runner.ts';
import type { Clock } from '../kernel/clock.ts';
import { createCommandRunner } from '../pipeline/create-command-runner.ts';
import { answerConsumerCommands } from './answer-consumer-commands.ts';
import { answerJobCommands } from './answer-job-commands.ts';
import { answerQueuePauses } from './answer-queue-pauses.ts';
import { answerRetireCommand } from './answer-retire-command.ts';
import type { Connected } from './connected.ts';
import type { ControlPath } from './control-path.ts';
import { routeControlCommands } from './route-control-commands.ts';
import type { ServedApp } from './served-app.ts';

/**
 * The command runner of the invoker: the write path, with the control commands routed to the
 * control path (S-109), and `core.retireApiVersion` (18.5), `core.pauseQueue` and
 * `core.resumeQueue` (S-121), `core.replayJob` and `core.discardJob` (9.5.4) answered by the
 * runtime, and `core.unparkStream` passed to the event workers of the process.
 */
export function controlCommandsOf(input: {
  readonly connected: Connected;
  readonly controlPath: ControlPath;
  readonly served: readonly ServedApp[];
  readonly clock: Clock;
  readonly eventWorkers: readonly EventWorker[];
}): CommandRunner {
  const { connected, controlPath, served, clock, eventWorkers } = input;
  const apps = new Map(served.map((app) => [app.id, app]));
  return answerConsumerCommands(
    answerJobCommands(
      answerQueuePauses(
        answerRetireCommand(
          routeControlCommands(
            createCommandRunner({
              deploymentId: connected.control.deploymentId,
              nodeId: connected.nodeId,
              hybridClock: connected.hybridClock,
              ...(connected.egress === undefined ? {} : { egress: connected.egress }),
            }),
            controlPath,
          ),
          connected.control,
          apps,
          clock,
        ),
        connected.control,
        clock,
      ),
      connected,
      apps,
      clock,
    ),
    eventWorkers,
  );
}
