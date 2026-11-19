import { buildRouteMap } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import type { CommandRoutes } from '../../routes/command-routes.ts';
import { jobsPauseCommand } from './pause.ts';
import { jobsResumeCommand } from './resume.ts';

/** The `jobs` command group (section 16.9.7): `pause` and `resume` of queues (S-121). */
export const jobsRoutes: CommandRoutes = {
  jobs: buildRouteMap<string, CliContext>({
    routes: { pause: jobsPauseCommand, resume: jobsResumeCommand },
    docs: { brief: 'Pause and resume queues.' },
  }),
};
