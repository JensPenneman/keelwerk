# List backends

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator lists the backends of the deployment with id, name, app, placement, API version and status.

<!-- src: packages/cli/src/commands/backend/list.ts:1-38 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs backend list"])
  S1{"Deployment accepts the call?"}
  E1(["E1: passed through"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result           | When                               | The caller receives              | Proved by                                                                                                                               |
| --- | ---------------- | ---------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The deployment refuses the action. | The exit code of the error kind. | none                                                                                                                                    |
| E2  | `ok`             | The query succeeds.                | Exit 0 and one row per backend.  | [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend list and tenant list read the control store through the socket" |

<!-- src: packages/cli/src/commands/backend/list.ts:1-38, packages/cli/src/commands/operator/run-operator-action.ts:1-64, packages/cli/test/operator-socket.test.ts:1-299 -->

## Steps

- **S1** The action `core.backend.query` is sent; all pages are followed.

<!-- src: packages/cli/src/commands/backend/list.ts:1-38, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/backend/list.ts:1-38, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Where to go next

- [Create a backend](create-a-backend.md): adds a backend.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
