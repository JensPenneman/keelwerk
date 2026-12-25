# @keelwerk/cli

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=cli (written by pnpm docs:tables) -->

| Category              | On npm | Needs                                                                               | Works with |
| --------------------- | ------ | ----------------------------------------------------------------------------------- | ---------- |
| ✚ Clients and tooling | yes    | [Client](../client/README.md), [Core](../core/README.md), [Data](../data/README.md) | none       |

<!-- src: packages/cli/package.json:1-60 -->

<!-- table:end -->

The command line of keelwerk: it builds, checks, runs and operates a keelwerk project, and calls the actions of a deployment, from a terminal.

<!-- src: packages/cli/package.json:18-22, packages/cli/src/build-cli-app.ts:1-73 -->

## Why use it

- Exit codes name the error kind: usage is 2 and an interrupt is 130.
- A retry after a network failure reuses the command id, so a command is never applied twice.
- A profile or credentials file is written with mode 0600, and the token of a profile is never printed.
- A URL that uses `http://` for a host that is not loopback is refused before anything is sent.
- `generate --check` exits 1 when a generated file differs from its sources and writes nothing.

<!-- src: packages/cli/test/exit-codes.test.ts:1-95, packages/cli/test/retries.test.ts:1-50, packages/cli/test/profiles.test.ts:1-162, packages/cli/test/connections.test.ts:1-94, packages/cli/test/generate-check.test.ts:1-171, packages/cli/test/login.test.ts:1-257 -->

## What it adds

### Entry points

<!-- table:entry-points package=cli (written by pnpm docs:tables) -->

| Import          | Main exports                                                | What they give you                                                                                                                   |
| --------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `@keelwerk/cli` | `exitCodeFor`                                               | The exit code for a usage failure, an interrupt or an error of a given kind.                                                         |
| `@keelwerk/cli` | `buildActionRoutes`, `flagFor`                              | The `call` route map built from a surface, and the flag for one field of an action's input.                                          |
| `@keelwerk/cli` | `CliContext`, `UntypedClient`, `CallOptions`, `Credentials` | The types of what every command receives, the client keyed by action reference, the options of one call, and the stored credentials. |
| `@keelwerk/cli` | `OutputWriter`, `OutputChoice`, `version`                   | The writer that prints in the chosen format, the format and fields a command picks, and the version string of the package.           |
| `keelwerk`      | binary `dist/bin/keelwerk.js`                               | The command line itself.                                                                                                             |

<!-- table:end -->

<!-- src: packages/cli/src/index.ts:1-8, packages/cli/package.json:9-22, packages/cli/src/exit-code-for.ts:1-37, packages/cli/src/output/output-writer.ts:1-23, packages/cli/src/untyped-client.ts:1-31 -->

### Commands

<!-- table:commands package=cli (written by pnpm docs:tables) -->

| Command                      | What it does                                                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `call <reference>`           | Invokes one action of the surface; flags and arguments come from the action's input. See Call an action.                          |
| `call list`                  | Lists every action reference of the surface with its kind and description.                                                        |
| `profile add <name> <url>`   | Saves a named connection, optionally with a token.                                                                                |
| `profile list`               | Lists the saved profiles and marks the current one.                                                                               |
| `profile show [name]`        | Shows one profile without its token.                                                                                              |
| `profile use <name>`         | Makes a profile current.                                                                                                          |
| `profile remove <name>`      | Removes a profile and the credential only it used.                                                                                |
| `login`                      | Signs in with the deployment's login action, or stores a pasted token.                                                            |
| `logout`                     | Removes the credential of the current profile.                                                                                    |
| `completion <shell>`         | Prints a completion script for bash, zsh or fish.                                                                                 |
| `backend create`             | Creates a backend through the deployment level.                                                                                   |
| `backend list`               | Lists the backends.                                                                                                               |
| `tenant create <name>`       | Creates a tenant in a backend.                                                                                                    |
| `tenant enter <name or id>`  | Enters a tenant with a stated reason.                                                                                             |
| `tenant list`                | Lists the tenants.                                                                                                                |
| `operator token issue`       | Issues an operator token and prints it once.                                                                                      |
| `operator token list`        | Lists the operator tokens.                                                                                                        |
| `operator token revoke <id>` | Revokes an operator token.                                                                                                        |
| `introspect`                 | Prints the surface as a tree; the subcommands `modules`, `actions`, `entity`, `policies`, `extensions` and `diff` list one part.  |
| `explain`                    | Explains a decision, a dry run, a trace or a redecide.                                                                            |
| `db plan [track]`            | Shows the migration files the definitions call for.                                                                               |
| `db generate <track>`        | Writes the next migration file of a track.                                                                                        |
| `db check`                   | Replays the migrations on a scratch database and compares with the snapshots.                                                     |
| `db apply (alias migrate)`   | Applies the pending migration files of the deployment.                                                                            |
| `db status`                  | Lists applied and pending migration files.                                                                                        |
| `db verify`                  | Compares event chains with the anchors in the ledger sinks.                                                                       |
| `surface diff`               | Compares API surfaces with a git ref.                                                                                             |
| `surface version new <date>` | Adds a dated API version to the ledger.                                                                                           |
| `surface retire <version>`   | Retires an API version on the deployment.                                                                                         |
| `surface usage`              | Shows how callers use the API versions.                                                                                           |
| `init [dir]`                 | Creates a project in the canonical layout.                                                                                        |
| `new <kind> <reference>`     | Scaffolds one part where its reference puts it.                                                                                   |
| `module new <reference>`     | Alias of `new module`.                                                                                                            |
| `generate`                   | Writes, or with `--check` compares, the generated files.                                                                          |
| `build`                      | Runs the checks of continuous integration locally.                                                                                |
| `dev`                        | Runs the project in development with restart on change.                                                                           |
| `start`                      | Runs one process of the deployment in production mode.                                                                            |
| `doctor`                     | Checks the environment, the layout and the deployment.                                                                            |
| `jobs stats`                 | Shows the statistics per queue and capability set, dead letters included.                                                         |
| `jobs lanes`                 | Shows the busiest lanes of every namespace, 20 unless `--limit` says otherwise.                                                   |
| `jobs list`                  | Lists the dead letters, or the jobs of another `--state`, never their input.                                                      |
| `jobs explain <id>`          | Explains why one job waits; `--namespace` names the namespace that holds the id.                                                  |
| `jobs pause <queue>`         | Pauses a queue, with a stated reason, for a namespace or all and for one scope or all; running jobs finish, nothing new is taken. |
| `jobs resume <queue>`        | Removes the pause of exactly the queue, namespace and scope given.                                                                |
| `jobs replay <id>`           | Puts a dead job back in its queue with its attempts started again; `--namespace` names the namespace that holds the id.           |
| `jobs discard <id>`          | Removes a dead job for good; `--namespace` names the namespace that holds the id.                                                 |
| `consumers list`             | Lists the lease row of every consumer, or with `--parked` the parked streams, at most 1000 of each.                               |
| `consumers unpark`           | Replays one parked stream, named by `<consumer> <stream-type> <stream-id>`, `--namespace` and `--scope`.                          |

<!-- table:end -->

<!-- src: packages/cli/src/build-cli-app.ts:1-73, packages/cli/src/commands/jobs/jobs-routes.ts:13-28, packages/cli/src/commands/jobs/stats.ts:8-37, packages/cli/src/commands/jobs/lanes.ts:11-47, packages/cli/src/commands/jobs/list.ts:11-56, packages/cli/src/commands/jobs/explain.ts:8-35, packages/cli/src/commands/jobs/pause.ts:12-51, packages/cli/src/commands/jobs/resume.ts:9-43, packages/cli/src/commands/jobs/replay.ts:8-39, packages/cli/src/commands/jobs/discard.ts:8-39 -->

### Other parts

This package ships no other part.

<!-- src: packages/cli/package.json:1-60 -->

## Use it

Install it with `pnpm add @keelwerk/cli`.

```sh
pnpm exec keelwerk init my-platform --scope @acme
cd my-platform && pnpm install && pnpm exec keelwerk generate && pnpm exec keelwerk dev
```

- `call` and `introspect` need a surface: from `--socket`, a profile, or the project's running `dev`, else the app in process.
- `--output` chooses `text`, `table`, `json`, `yaml` or `ndjson`; `--fields` picks the columns.
- The connection is chosen in this order: `--socket`, `--profile`, the environment value `KEELWERK_PROFILE`, the current profile, the project.

<!-- src: packages/cli/src/commands/init/init.ts:1-53, packages/cli/src/connections/project-connection.ts:1-113, packages/cli/src/context/resolve-profile.ts:1-70, packages/cli/src/routes/common-flags.ts:1-72, packages/cli/src/output/output-formats.ts:1-3 -->

## Flows

<!-- table:flows package=cli (written by pnpm docs:tables) -->

| Flow                                                                                   | Starts when                           | Endings                     |
| -------------------------------------------------------------------------------------- | ------------------------------------- | --------------------------- |
| [Show the migration plan](docs/flows/show-the-migration-plan.md)                       | A developer runs db plan              | 3: 2 ok, 1 other            |
| [Write the next migration file](docs/flows/write-the-next-migration-file.md)           | A developer runs db generate          | 4: 2 ok, 2 other            |
| [Check migrations against snapshots](docs/flows/check-migrations-against-snapshots.md) | A developer runs db check             | 3: 2 ok, 1 other            |
| [Open the deployment](docs/flows/open-the-deployment.md)                               | A deployment command starts           | 8: 5 refused, 3 other       |
| [Apply migrations](docs/flows/apply-migrations.md)                                     | A developer runs db apply             | 4: 2 ok, 1 refused, 1 other |
| [Show migration status](docs/flows/show-migration-status.md)                           | A developer runs db status            | 2: 2 ok                     |
| [Verify ledger anchors](docs/flows/verify-ledger-anchors.md)                           | A developer runs db verify            | 2: 1 ok, 1 other            |
| [Generate artefacts](docs/flows/generate-artefacts.md)                                 | A developer runs generate             | 5: 2 ok, 3 other            |
| [Build the project](docs/flows/build-the-project.md)                                   | A developer runs build                | 2: 1 ok, 1 other            |
| [Run the project in development](docs/flows/run-the-project-in-development.md)         | A developer runs dev                  | 2: 1 ok, 1 other            |
| [Check the project](docs/flows/check-the-project.md)                                   | A developer runs doctor               | 3: 1 ok, 2 other            |
| [Create a project](docs/flows/create-a-project.md)                                     | A developer runs init                 | 6: 2 ok, 4 other            |
| [Create a part](docs/flows/create-a-part.md)                                           | A developer runs new                  | 1: 1 ok                     |
| [Prepare a scaffold request](docs/flows/prepare-a-scaffold-request.md)                 | The new command starts                | 8: 8 other                  |
| [Plan and write the files of a part](docs/flows/plan-and-write-the-files-of-a-part.md) | A scaffold request is ready           | 4: 2 ok, 2 other            |
| [Print a completion script](docs/flows/print-a-completion-script.md)                   | A developer runs completion           | 2: 1 ok, 1 other            |
| [Call an action](docs/flows/call-an-action.md)                                         | A caller runs call with a reference   | 4: 2 ok, 1 refused, 1 other |
| [Check the flags of a call](docs/flows/check-the-flags-of-a-call.md)                   | The call command starts               | 4: 4 other                  |
| [Assemble the input of a call](docs/flows/assemble-the-input-of-a-call.md)             | The call command has its flags        | 4: 4 other                  |
| [Follow a subscription](docs/flows/follow-a-subscription.md)                           | A subscription action is called       | 3: 2 ok, 1 other            |
| [Wait for a receipt](docs/flows/wait-for-a-receipt.md)                                 | A call has --wait and a receipt       | 6: 1 ok, 3 refused, 2 other |
| [Wait for effects](docs/flows/wait-for-effects.md)                                     | A call has --wait-effects             | 8: 2 ok, 4 refused, 2 other |
| [Run the command line](docs/flows/run-the-command-line.md)                             | A person runs the keelwerk binary     | 4: 2 ok, 2 other            |
| [Sign in](docs/flows/sign-in.md)                                                       | A person runs login                   | 2: 1 ok, 1 other            |
| [Sign in with a login action](docs/flows/sign-in-with-a-login-action.md)               | The login command has no --token      | 7: 1 ok, 1 refused, 5 other |
| [Sign in with a pasted token](docs/flows/sign-in-with-a-pasted-token.md)               | The login command has --token         | 2: 1 ok, 1 other            |
| [Sign out](docs/flows/sign-out.md)                                                     | A person runs logout                  | 3: 2 ok, 1 other            |
| [Add a profile](docs/flows/add-a-profile.md)                                           | A person runs profile add             | 5: 2 ok, 3 other            |
| [Show a profile](docs/flows/show-a-profile.md)                                         | A person runs profile show            | 3: 1 ok, 2 other            |
| [Use a profile](docs/flows/use-a-profile.md)                                           | A person runs profile use             | 2: 1 ok, 1 other            |
| [Remove a profile](docs/flows/remove-a-profile.md)                                     | A person runs profile remove          | 3: 2 ok, 1 other            |
| [Start the server](docs/flows/start-the-server.md)                                     | An operator runs start                | 4: 1 ok, 1 refused, 2 other |
| [Manage operator tokens](docs/flows/manage-operator-tokens.md)                         | An operator runs operator token       | 2: 1 ok, 1 other            |
| [Create a backend](docs/flows/create-a-backend.md)                                     | An operator runs backend create       | 3: 1 ok, 2 other            |
| [List backends](docs/flows/list-backends.md)                                           | An operator runs backend list         | 2: 1 ok, 1 other            |
| [Create a tenant](docs/flows/create-a-tenant.md)                                       | An operator runs tenant create        | 4: 1 ok, 3 other            |
| [Enter a tenant](docs/flows/enter-a-tenant.md)                                         | An operator runs tenant enter         | 5: 1 ok, 4 other            |
| [List tenants](docs/flows/list-tenants.md)                                             | An operator runs tenant list          | 3: 1 ok, 2 other            |
| [Compare API surfaces](docs/flows/compare-api-surfaces.md)                             | A developer runs surface diff         | 4: 1 ok, 3 other            |
| [Cut an API version](docs/flows/cut-an-api-version.md)                                 | A developer runs surface version new  | 5: 1 ok, 4 other            |
| [Retire an API version](docs/flows/retire-an-api-version.md)                           | An operator runs surface retire       | 3: 1 ok, 2 other            |
| [Show API usage](docs/flows/show-api-usage.md)                                         | An operator runs surface usage        | 2: 1 ok, 1 other            |
| [Pause a queue](docs/flows/pause-a-queue.md)                                           | An operator runs jobs pause           | 4: 1 ok, 3 other            |
| [Resume a queue](docs/flows/resume-a-queue.md)                                         | An operator runs jobs resume          | 3: 1 ok, 2 other            |
| [Replay a dead letter](docs/flows/replay-a-dead-letter.md)                             | An operator runs jobs replay          | 3: 1 ok, 2 other            |
| [Discard a dead letter](docs/flows/discard-a-dead-letter.md)                           | An operator runs jobs discard         | 3: 1 ok, 2 other            |
| [List consumers](docs/flows/list-consumers.md)                                         | An operator runs consumers list       | 3: 1 ok, 2 other            |
| [Unpark a stream](docs/flows/unpark-a-stream.md)                                       | An operator runs consumers unpark     | 4: 1 ok, 3 other            |
| [Inspect the queues](docs/flows/inspect-the-queues.md)                                 | An operator inspects the queues       | 5: 2 ok, 3 other            |
| [Explain a decision](docs/flows/explain-a-decision.md)                                 | A developer runs explain              | 2: 1 ok, 1 other            |
| [Check a redecide request](docs/flows/check-a-redecide-request.md)                     | The explain command has --redecide    | 4: 4 other                  |
| [Check an explain request](docs/flows/check-an-explain-request.md)                     | The explain command has no --redecide | 6: 6 other                  |
| [Introspect an app](docs/flows/introspect-an-app.md)                                   | A developer runs introspect           | 3: 1 ok, 2 other            |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=cli (written by pnpm docs:tables) -->

| Code                          | Kind                   | HTTP | Message                                                                                                                              |
| ----------------------------- | ---------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `cli.unreachable`             | unavailable            | none | The deployment is unreachable, followed by the reason.                                                                               |
| `cli.bad_response`            | by status, or internal | none | The deployment answered a status without a usable error, a body that is not JSON, or 200 with something that is not an event stream. |
| `cli.login_without_token`     | internal               | none | The login action answered without the member that holds the token.                                                                   |
| `cli.explain_unavailable`     | not_implemented        | none | The flag `--explain` of `call` is refused.                                                                                           |
| `cli.receipt_not_found`       | not_found              | none | The receipt does not exist.                                                                                                          |
| `cli.wait_timeout`            | unavailable            | none | The command or the effects did not finish within the time given.                                                                     |
| `cli.wait_unavailable`        | unsupported            | none | The deployment gave no receipt id to wait on for this command.                                                                       |
| `cli.wait_failed`             | unavailable            | none | The wait for the effects failed, followed by the reason.                                                                             |
| `cli.effect_not_found`        | not_found              | none | Some of the effects are not known to this caller.                                                                                    |
| `cli.effect_failed`           | internal               | none | An effect failed or was abandoned without an error of its own.                                                                       |
| `cli.deployment_not_loadable` | unavailable            | none | The deployment file could not be loaded, or its default export is not a deployment.                                                  |
| `cli.adapter_missing`         | unavailable            | none | No infrastructure entry provides the adapter of a placement.                                                                         |
| `cli.placement_url_unset`     | unavailable            | none | The URL of a placement reads an environment variable that is not set.                                                                |
| `cli.placement_unreachable`   | unavailable            | none | A placement or the control store could not be connected.                                                                             |
| `cli.deployment_id_unread`    | unavailable            | none | The recorded deployment id could not be read; the database was not changed.                                                          |
| `cli.live_processes_unread`   | unavailable            | none | The live processes could not be read, so a contract step stays pending.                                                              |
| `cli.migration_failed`        | internal               | none | A migration failed; the message starts with the placement and the app.                                                               |

<!-- table:end -->

<!-- src: packages/cli/src/context/create-http-link.ts:1-215, packages/cli/src/context/retry-unreachable.ts:1-38, packages/cli/src/db/open-deployment.ts:1-127, packages/cli/src/db/apply-deployment.ts:1-84, packages/cli/src/routes/wait-effects.ts:1-137, packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/src/routes/run-action.ts:1-111, packages/cli/src/commands/login/login.ts:1-134 -->

<!-- table:error-codes package=cli (written by pnpm docs:tables) -->

| Code                          | HTTP | When                                                                                    | Flows                                                                                                      |
| ----------------------------- | ---- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `cli.adapter_missing`         | none | No infrastructure entry provides the adapter.                                           | [Open the deployment](docs/flows/open-the-deployment.md)                                                   |
| `cli.deployment_id_unread`    | none | Reading the recorded deployment id throws.                                              | [Open the deployment](docs/flows/open-the-deployment.md)                                                   |
| `cli.deployment_not_loadable` | none | The import throws or the default export is no deployment.                               | [Open the deployment](docs/flows/open-the-deployment.md)                                                   |
| `cli.effect_failed`           | none | An effect failed or was abandoned without an error.                                     | [Wait for effects](docs/flows/wait-for-effects.md)                                                         |
| `cli.effect_not_found`        | none | An effect is unknown to the caller.                                                     | [Wait for effects](docs/flows/wait-for-effects.md)                                                         |
| `cli.explain_unavailable`     | none | `--explain` is given.                                                                   | [Call an action](docs/flows/call-an-action.md)                                                             |
| `cli.live_processes_unread`   | none | With `--contract`, the live processes could not be read.                                | [Apply migrations](docs/flows/apply-migrations.md)                                                         |
| `cli.login_without_token`     | none | The answer has no token member.                                                         | [Sign in with a login action](docs/flows/sign-in-with-a-login-action.md)                                   |
| `cli.placement_unreachable`   | none | The connect to the control store or a placement fails.                                  | [Open the deployment](docs/flows/open-the-deployment.md)                                                   |
| `cli.placement_url_unset`     | none | The URL reads an environment variable that is not set.                                  | [Open the deployment](docs/flows/open-the-deployment.md)                                                   |
| `cli.receipt_not_found`       | none | The receipt is not in the answer.                                                       | [Wait for a receipt](docs/flows/wait-for-a-receipt.md)                                                     |
| `cli.wait_failed`             | none | The watch fails after the commit.                                                       | [Wait for effects](docs/flows/wait-for-effects.md)                                                         |
| `cli.wait_timeout`            | none | The time given to `--wait` ends first; The effects do not settle within the time given. | [Wait for a receipt](docs/flows/wait-for-a-receipt.md), [Wait for effects](docs/flows/wait-for-effects.md) |
| `cli.wait_unavailable`        | none | The answer has no receipt id.                                                           | [Wait for a receipt](docs/flows/wait-for-a-receipt.md)                                                     |
| `core.unavailable`            | none | The process stops because a restore is detected under it.                               | [Start the server](docs/flows/start-the-server.md)                                                         |

<!-- table:end -->

A command ends with an exit code and prints no HTTP status; the table of exit codes under Fixed limits lists them. Usage failures have no error code; they end with exit code 2.

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=cli (written by pnpm docs:tables) -->

| Setting              | Type              | Range        | Default                      | What it sets                                                         |
| -------------------- | ----------------- | ------------ | ---------------------------- | -------------------------------------------------------------------- |
| `KEELWERK_PROFILE`   | environment value | profile name | none                         | The profile to use when `--profile` is not given.                    |
| `KEELWERK_TOKEN`     | environment value | token        | none                         | A token that replaces the stored credential when it is not empty.    |
| `KEELWERK_CONFIG`    | environment value | file path    | the nearest deployment file  | The deployment file of the project.                                  |
| `KEELWERK_LOG_LEVEL` | environment value | log level    | `info`                       | The level of the JSON log of `start`.                                |
| `XDG_CONFIG_HOME`    | environment value | folder       | `.config` in the home folder | Where `profiles.json` and `credentials.json` live, under `keelwerk`. |
| `XDG_CACHE_HOME`     | environment value | folder       | `.cache` in the home folder  | Where the cached API surfaces live, under `keelwerk/surfaces`.       |

<!-- table:end -->

<!-- src: packages/cli/src/context/resolve-profile.ts:1-70, packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/context/find-deployment-file.ts:1-39, packages/cli/src/context/config-dir.ts:1-7, packages/cli/src/context/cache-dir.ts:1-7, packages/cli/src/surface-cache.ts:1-53 -->

The global flags `--profile`, `--backend`, `--tenant`, `--socket` and `--config` are read before the command runs and win over the environment values.

<!-- src: packages/cli/src/context/scan-global-options.ts:1-26, packages/cli/src/context/resolve-profile.ts:1-70 -->

### Fixed limits

| Limit                                           | Value                                                                                                                                                | Applies to                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Exit code of an error kind                      | validation 3, unauthenticated 4, forbidden 5, not_found 6, conflict 7, rate_limited 8, not_implemented 9, unavailable 10, unsupported 11, internal 1 | Every command that ends with an error of the deployment |
| Exit code of a usage failure                    | `2`                                                                                                                                                  | Every command                                           |
| Exit code of an interrupt                       | `130`                                                                                                                                                | Every command; a second signal ends the process at once |
| Tries of a request to an unreachable deployment | `3`, after 200 ms and 400 ms                                                                                                                         | Every call over the network                             |
| Pauses of a receipt wait                        | `250` ms doubling up to `2000` ms                                                                                                                    | `call --wait`                                           |
| Stop deadline of the server                     | `60000` ms                                                                                                                                           | `start`                                                 |
| Rows of the usage list                          | `1000`                                                                                                                                               | `surface usage`                                         |
| Rows of each list of `consumers list`           | `1000`                                                                                                                                               | `consumers list`                                        |
| Producer child process                          | `120000` ms                                                                                                                                          | `generate`                                              |

<!-- src: packages/cli/src/exit-code-for.ts:1-37, packages/cli/src/context/retry-unreachable.ts:1-38, packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/commands/surface/usage.ts:1-42, packages/cli/src/producers/run-producers-isolated.ts:1-62, packages/cli/src/bin/keelwerk.ts:1-36 -->

## Related packages

<!-- table:related package=cli (written by pnpm docs:tables) -->

| Package                       | Relation | What it adds here                                                        |
| ----------------------------- | -------- | ------------------------------------------------------------------------ |
| [Client](../client/README.md) | needs    | The retry policy and the live frames that the CLI's connections use.     |
| [Core](../core/README.md)     | needs    | The runtime, the API surface and the error kinds the commands work with. |
| [Data](../data/README.md)     | needs    | The migration planner behind `db plan` and `db generate`.                |

<!-- table:end -->

<!-- src: packages/cli/package.json:23-31, packages/cli/src/context/create-untyped-client.ts:1-82, packages/cli/src/commands/db/plan.ts:1-76 -->
