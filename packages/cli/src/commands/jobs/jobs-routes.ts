import { buildRouteMap } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import type { CommandRoutes } from '../../routes/command-routes.ts';
import { jobsExplainCommand } from './explain.ts';
import { jobsLanesCommand } from './lanes.ts';
import { jobsListCommand } from './list.ts';
import { jobsPauseCommand } from './pause.ts';
import { jobsResumeCommand } from './resume.ts';
import { jobsStatsCommand } from './stats.ts';

/** The `jobs` command group (section 16.9.7): `stats`, `lanes`, `list` and `explain` read the queues; `pause` and `resume` stop and restart them (S-121). */
export const jobsRoutes: CommandRoutes = {
  jobs: buildRouteMap<string, CliContext>({
    routes: {
      stats: jobsStatsCommand,
      lanes: jobsLanesCommand,
      list: jobsListCommand,
      explain: jobsExplainCommand,
      pause: jobsPauseCommand,
      resume: jobsResumeCommand,
    },
    docs: { brief: 'Inspect, pause and resume the queues.' },
  }),
};
