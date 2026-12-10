# Run the project in development

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer runs the type checker, the generated files, the development database and the app together; each settled file change restarts the app.

<!-- src: packages/cli/src/commands/dev/dev.ts:1-53, packages/cli/src/dev/supervisor.ts:1-130, packages/cli/src/dev/dev-cycle.ts:1-98 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs dev"])
  S1{"Deployment file found?"}
  S2["Write the dev deployment"]
  S3["Start the type checker"]
  S4["Probe the deployment"]
  S5["Start the app"]
  S6["Watch the files"]
  S7["Stop on the signal"]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result        | When                               | The caller receives                                                                       | Proved by                                                                                                                                                                                                                                   |
| --- | ------------- | ---------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | No deployment file is found.       | Exit 2; the message names the two file names and `--config`.                              | `packages/cli/src/commands/dev/dev.ts:35-39`                                                                                                                                                                                                |
| E2  | `ok`          | The caller interrupts the command. | The app and the type checker stop; the exit code is 130 when the signal was an interrupt. | [dev.test.ts](../../test/dev.test.ts): "starts a project from init on PGlite and mounts a part added during the run"; [dev.test.ts](../../test/dev.test.ts): "starts again after an app that had to be killed left its registration behind" |

<!-- src: packages/cli/src/commands/dev/dev.ts:1-53, packages/cli/src/dev/supervisor.ts:1-130, packages/cli/src/dev/dev-cycle.ts:1-98, packages/cli/src/dev/dev-deployment.ts:1-54, packages/cli/src/dev/watch-workspace.ts:1-43, packages/cli/src/dev/is-ignored-change.ts:1-19, packages/cli/src/dev/type-checker-command.ts:1-10, packages/cli/test/dev.test.ts:1-150, packages/cli/src/commands/dev/dev.ts:40-47 -->

## Steps

- **S1** The file comes from `--config`, `KEELWERK_CONFIG` or the nearest `keelwerk.config.ts` or `.launchway/deployment.ts`; its folder is the project root.
- **S2** The file `.keelwerk/dev-deployment.ts` moves every placement to an embedded PGlite database under `.keelwerk/dev-db`. A ledger file is added and a master key is made once in `.keelwerk/dev-master-key`.
- **S3** Unless `--no-types` is given, `pnpm exec tsc -b --watch --preserveWatchOutput` runs and its status shows in the status line.
- **S4** A cycle stops the app, runs the manifest producer, then a probe child that loads the deployment, runs the producers and synchronises the database.
- **S5** The app child starts and the cycle waits for its ready line. A failed probe or app shows "failed"; watching goes on.
- **S6** Changes outside `node_modules`, `dist`, `generated`, `.keelwerk` and `.git` are collected for 100 ms; a settled change starts the next cycle.
- **S7** The first interrupt stops the watcher, the loop, the app (2000 ms to stop) and the type checker.

<!-- src: packages/cli/src/dev/debounce.ts:2, packages/cli/src/commands/dev/dev.ts:1-53, packages/cli/src/dev/supervisor.ts:1-130, packages/cli/src/dev/dev-cycle.ts:1-98, packages/cli/src/dev/dev-deployment.ts:1-54, packages/cli/src/dev/dev-env.ts:1-38, packages/cli/src/dev/watch-workspace.ts:1-43, packages/cli/src/dev/is-ignored-change.ts:1-19, packages/cli/src/dev/type-checker-command.ts:1-10, packages/cli/src/dev/stop-deadline.ts:1-2 -->

## Settings and limits

- `--no-types`: flag, default off; leaves the type checker out.
- The probe child gets 10000 ms without a sign of progress while it imports and 60000 ms for a step; a longer stall fails the cycle.
- The app child gets 1500 ms to stop between cycles.

<!-- src: packages/cli/src/dev/probe-limit.ts:5, packages/cli/src/dev/probe-step-limit.ts:7, packages/cli/src/commands/dev/dev.ts:1-53, packages/cli/src/dev/supervisor.ts:1-130, packages/cli/src/dev/dev-cycle.ts:1-98, packages/cli/src/dev/dev-deployment.ts:1-54, packages/cli/src/dev/dev-env.ts:1-38, packages/cli/src/dev/watch-workspace.ts:1-43, packages/cli/src/dev/is-ignored-change.ts:1-19, packages/cli/src/dev/type-checker-command.ts:1-10, packages/cli/src/dev/stop-deadline.ts:1-2 -->

## Where to go next

- [Start the server](start-the-server.md): the same app in production mode.
- [Boot an app](boot-an-app.md): starts the runtime of the app child.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
