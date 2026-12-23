import { buildRouteMap } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import type { CommandRoutes } from '../../routes/command-routes.ts';
import { jobsDiscardCommand } from './discard.ts';
import { jobsExplainCommand } from './explain.ts';
import { jobsLanesCommand } from './lanes.ts';
import { jobsListCommand } from './list.ts';
import { jobsPauseCommand } from './pause.ts';
import { jobsReplayCommand } from './replay.ts';
import { jobsResumeCommand } from './resume.ts';
import { jobsStatsCommand } from './stats.ts';

/** The `jobs` command group (section 16.9.7): `stats`, `lanes`, `list` and `explain` read the queues; `pause` and `resume` stop and restart them (S-121); `replay` and `discard` act on a dead job. */
export const jobsRoutes: CommandRoutes = {
  jobs: buildRouteMap<string, CliContext>({
    routes: {
      stats: jobsStatsCommand,
      lanes: jobsLanesCommand,
      list: jobsListCommand,
      explain: jobsExplainCommand,
      pause: jobsPauseCommand,
      resume: jobsResumeCommand,
      replay: jobsReplayCommand,
      discard: jobsDiscardCommand,
    },
    docs: { brief: 'Inspect, pause and resume the queues; replay or discard dead jobs.' },
  }),
};
