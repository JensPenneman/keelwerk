# List tenants

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator lists the tenants of the deployment, or of one backend.

<!-- src: packages/cli/src/commands/tenant/list.ts:1-53 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs tenant list"])
  S1{"Backend name is known?"}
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

| End | Result           | When                               | The caller receives                                                        | Proved by                                                                                                                                                                                                                                                                                                           |
| --- | ---------------- | ---------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | No backend has the name.           | Exit 2 and "No backend is named".                                          | [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend list and tenant list read the control store through the socket"                                                                                                                                                                             |
| E2  | `passed through` | The deployment refuses the action. | The exit code of the error kind.                                           | `packages/cli/src/commands/tenant/list.ts:49-50`                                                                                                                                                                                                                                                                    |
| E3  | `ok`             | The query succeeds.                | Exit 0 and per tenant id, name, backend id, domains, placement and status. | [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend list and tenant list read the control store through the socket"; [call-project.test.ts](../../test/call-project.test.ts): "in a project the CLI creates a backend and a tenant through the control path and lists them in the next process" |

<!-- src: packages/cli/src/commands/tenant/list.ts:1-53, packages/cli/src/connections/backend-id-of.ts:1-26, packages/cli/test/operator-socket.test.ts:1-299, packages/cli/test/call-project.test.ts:1-126, packages/cli/src/connections/backend-id-of.ts:24, packages/cli/src/commands/tenant/list.ts:31-47 -->

## Steps

- **S1** With `--backend` or a profile backend, the backend id is looked up; only its tenants are shown.
- **S2** The action `core.tenant.query` is sent and all pages are followed.

<!-- src: packages/cli/src/commands/tenant/list.ts:1-53, packages/cli/src/connections/backend-id-of.ts:1-26 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/tenant/list.ts:1-53, packages/cli/src/connections/backend-id-of.ts:1-26 -->

## Where to go next

- [Create a tenant](create-a-tenant.md): adds a tenant.
- [Look up a backend id](look-up-a-backend-id.md): turns the backend name into its id.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
