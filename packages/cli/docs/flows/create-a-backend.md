# Create a backend

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator creates a backend, a set of tenants of one app on one placement, through the deployment level of the control path.

<!-- src: packages/cli/src/commands/backend/create.ts:1-64, packages/cli/src/commands/backend/backend-create-flags.ts:1-20 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs backend create"])
  S1{"App and placement given?"}
  S2{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: passed through"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result           | When                                                                   | The caller receives                                | Proved by                                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------- | ---------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--app` or `--placement` is missing.                                   | Exit 2 and the missing flag.                       | none                                                                                                                                                                                                                                                                                                                                            |
| E2  | `passed through` | The deployment refuses the action, for example for a name that exists. | The exit code of the error kind.                   | [call-project.test.ts](../../test/call-project.test.ts): "in a project the CLI creates a backend and a tenant through the control path and lists them in the next process"                                                                                                                                                                      |
| E3  | `ok`             | The backend is created.                                                | Exit 0 and the answer in the chosen output format. | [call-project.test.ts](../../test/call-project.test.ts): "in a project the CLI creates a backend and a tenant through the control path and lists them in the next process"; [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend create and tenant create through the socket make the rows, and one command id gives one id" |

<!-- src: packages/cli/src/commands/backend/create.ts:1-64, packages/cli/src/commands/backend/backend-create-flags.ts:1-20, packages/cli/src/commands/operator/run-operator-action.ts:1-64, packages/cli/test/call-project.test.ts:1-126, packages/cli/test/operator-socket.test.ts:1-299 -->

## Steps

- **S1** The flags `--app` and `--placement` are required; `--api-version`, `--settings`, `--command-id` and `--input` are sent only when given. `--settings` is JSON text, `@file` or `-`.
- **S2** The action `core.backend.create` is sent with name, app, placement and the optional values.

<!-- src: packages/cli/src/commands/backend/create.ts:1-64, packages/cli/src/commands/backend/backend-create-flags.ts:1-20 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/backend/create.ts:1-64, packages/cli/src/commands/backend/backend-create-flags.ts:1-20 -->

## Where to go next

- [Create a tenant](create-a-tenant.md): adds a tenant to a backend.
- [List backends](list-backends.md): shows the backends.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
