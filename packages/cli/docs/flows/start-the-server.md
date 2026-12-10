# Start the server

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator runs one process of the deployment in production mode, as the server, the worker or both, until it is told to stop.

<!-- src: packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/serve/boot-app.ts:1-38 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs start"])
  S1{"Deployment file found?"}
  S2["Load the deployment"]
  S3{"App boots?"}
  S4["Log the listening line"]
  S5["Wait for a stop"]
  S6{"Runtime is in service?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: passed through"])
  E3(["E3: core.unavailable exit 10"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> S6
  S6 -->|"no"| E3
  S6 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result             | When                                                      | The caller receives                                          | Proved by                                                                                                                                                                                                                                                       |
| --- | ------------------ | --------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`      | No deployment file is found.                              | Exit 2; the message says what is missing.                    | [start.test.ts](../../test/start.test.ts): "says what is missing when there is no deployment file"                                                                                                                                                              |
| E2  | `passed through`   | The boot throws a keelwerk error.                         | The exit code of the error kind with its code and message.   | [start.test.ts](../../test/start.test.ts): "refuses an existing operator socket directory with mode 0755 and says how to fix it"                                                                                                                                |
| E3  | `core.unavailable` | The process stops because a restore is detected under it. | Exit 10 (unavailable), so a supervisor restarts the process. | [start-out-of-service.test.ts](../../test/start-out-of-service.test.ts): "stops the process and fails with core.unavailable so that its supervisor restarts it"                                                                                                 |
| E4  | `ok`               | The caller sends the stop signal.                         | Exit 0 after the app stops; exit 130 after an interrupt.     | [start.test.ts](../../test/start.test.ts): "runs a process of the deployment, logs JSON lines and stops on the interrupt"; [start-out-of-service.test.ts](../../test/start-out-of-service.test.ts): "an interrupt stops the process and ends without a failure" |

<!-- src: packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/serve/boot-app.ts:1-38, packages/cli/src/commands/start/start-flags.ts:1-16, packages/cli/test/start.test.ts:1-151, packages/cli/test/start-out-of-service.test.ts:1-53, packages/cli/src/commands/start/start.ts:48-52, packages/cli/src/commands/start/start.ts:61-66, packages/cli/src/commands/start/start.ts:80-87, packages/cli/src/commands/start/start.ts:69-79, packages/cli/src/bin/keelwerk.ts:27, packages/cli/src/commands/start/start.ts:88-89 -->

## Steps

- **S1** The file comes from `--config`, `KEELWERK_CONFIG` or the nearest `keelwerk.config.ts` or `.launchway/deployment.ts`.
- **S2** A JSON logger writes to standard output at the level `KEELWERK_LOG_LEVEL`, default `info`. A file that cannot be loaded, or whose default export is no deployment, ends the command with `cli.deployment_not_loadable`.
- **S3** The role is `serve` or `work` as `--role` says, else `all`; the environment is `production`. The app listens, opens the operator socket and starts its runtime.
- **S4** A line `listening` carries the port and the operator socket path.
- **S5** The command waits for the signal, or for the runtime to report it is out of service. Then it stops the app within 60000 ms.
- **S6** A runtime that is out of service has detected a restored database.

<!-- src: packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/serve/boot-app.ts:1-38, packages/cli/src/logging/json-logger.ts:1-21, packages/cli/src/db/load-definition.ts:18-36 -->

## Settings and limits

- `--role`: flag, `serve`, `work` or `all`; any other value runs as `all`.
- `KEELWERK_LOG_LEVEL`: environment value, default `info`.
- The app stops within 60000 ms of the signal.

<!-- src: packages/cli/src/commands/start/start.ts:1-92, packages/cli/src/serve/boot-app.ts:1-38, packages/cli/src/logging/json-logger.ts:1-21 -->

## Where to go next

- [Run the project in development](run-the-project-in-development.md): the development counterpart.
- [Boot an app](boot-an-app.md): starts the runtime of the process.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
