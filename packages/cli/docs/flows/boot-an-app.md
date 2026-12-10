# Boot an app

<!-- page: template=flow-page/1 head=a1eff492 -->

A process of a deployment starts its runtime with listeners and reports where it listens and how to stop it.

<!-- src: packages/cli/src/serve/boot-app.ts:15-38, packages/cli/src/serve/booted-app.ts:3-10 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Start the server](start-the-server.md), [Run the project in development](run-the-project-in-development.md).

## Diagram

```mermaid
flowchart TD
  START(["A process starts a deployment"])
  S1["Start the runtime with listeners"]
  S2{"The runtime starts?"}
  S3["Report port, socket and stop"]
  E1(["E1: passed through"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result           | When                                                                                           | The caller receives                                                                                     | Proved by                                                                                                                                  |
| --- | ---------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `passed through` | The runtime refuses or fails to start, or the signal ends a start that waits for its database. | The error of the runtime; the caller decides how to end.                                                | [boot-app.test.ts](../../test/boot-app.test.ts): "hands its signal to the runtime, which ends a start that waits for the database with it" |
| E2  | `ok`             | The runtime is running.                                                                        | The runtime, its port, its operator socket and a `stop` function that takes a deadline in milliseconds. | [boot-app.test.ts](../../test/boot-app.test.ts): "starts the runtime with listen on and reports the runtime port and operator socket"      |

<!-- src: packages/cli/src/serve/boot-app.ts:20-38, packages/cli/src/commands/start/start.ts:55-66, packages/cli/test/boot-app.test.ts:25-58, packages/cli/src/serve/boot-app.ts:24-31, packages/cli/src/serve/boot-app.ts:32-37 -->

## Steps

- **S1** The runtime gets the process role, the environment, the variables, the logger and the signal; `listen` is on. The runtime builds the HTTP host, mounts the transports and opens the listeners.
- **S3** `stop` stops accepting requests, drains until the deadline and closes the data layer. It calls the runtime's own `stop`.

The command `start` turns a runtime error into a CLI failure with the same kind and code. The development app of `dev` boots with the role `all` and the environment `development`.

<!-- src: packages/cli/src/serve/boot-app.ts:5-38, packages/cli/src/serve/booted-app.ts:3-10, packages/cli/src/commands/start/start.ts:55-66, packages/cli/src/dev/app-child.ts:22-33, packages/cli/test/boot-app.test.ts:40-46 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/serve/boot-app.ts:20-38 -->

## Where to go next

- [Start the server](start-the-server.md): runs the process until it is stopped.
- [Run the project in development](run-the-project-in-development.md): runs the app as a child process.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
