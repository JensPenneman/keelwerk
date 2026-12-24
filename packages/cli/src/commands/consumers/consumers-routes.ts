import { buildRouteMap } from '@stricli/core';
import type { CliContext } from '../../context/cli-context.ts';
import type { CommandRoutes } from '../../routes/command-routes.ts';
import { consumersListCommand } from './list.ts';
import { consumersUnparkCommand } from './unpark.ts';

/** The `consumers` command group (section 16.9.7): `list` shows the consumer leases or the parked streams, `unpark` replays one parked stream. */
export const consumersRoutes: CommandRoutes = {
  consumers: buildRouteMap<string, CliContext>({
    routes: {
      list: consumersListCommand,
      unpark: consumersUnparkCommand,
    },
    docs: { brief: 'List consumers and unpark parked streams.' },
  }),
};
