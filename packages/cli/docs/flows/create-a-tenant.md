# Create a tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator creates a tenant in a backend; the backend is given by name or id.

<!-- src: packages/cli/src/commands/tenant/create.ts:1-57, packages/cli/src/connections/backend-id-of.ts:1-26 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs tenant create"])
  S1{"Backend is given?"}
  S2{"Backend name is known?"}
  S3{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: passed through"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result           | When                                                 | The caller receives                 | Proved by                                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------- | ---------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | Neither `--backend` nor the profile names a backend. | Exit 2 and "--backend is required." | none                                                                                                                                                                                                                                                                                                                                            |
| E2  | `usage error`    | No backend has the name.                             | Exit 2 and "No backend is named".   | none                                                                                                                                                                                                                                                                                                                                            |
| E3  | `passed through` | The deployment refuses the action.                   | The exit code of the error kind.    | none                                                                                                                                                                                                                                                                                                                                            |
| E4  | `ok`             | The tenant is created.                               | Exit 0 and the answer.              | [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend create and tenant create through the socket make the rows, and one command id gives one id"; [call-project.test.ts](../../test/call-project.test.ts): "in a project the CLI creates a backend and a tenant through the control path and lists them in the next process" |

<!-- src: packages/cli/src/commands/tenant/create.ts:1-57, packages/cli/src/commands/tenant/tenant-create-flags.ts:1-22, packages/cli/src/connections/backend-id-of.ts:1-26, packages/cli/test/operator-socket.test.ts:1-299, packages/cli/test/call-project.test.ts:1-126 -->

## Steps

- **S1** The backend is `--backend` or the backend of the profile.
- **S2** An id starting `bknd_` is used as it is; a name is looked up with `core.backend.query`.
- **S3** The action `core.tenant.create` is sent with the backend id, name, domains and the optional placement and API version.

<!-- src: packages/cli/src/commands/tenant/create.ts:1-57, packages/cli/src/connections/backend-id-of.ts:1-26 -->

## Settings and limits

- `--domain`: flag, repeatable.

<!-- src: packages/cli/src/commands/tenant/create.ts:1-57, packages/cli/src/connections/backend-id-of.ts:1-26 -->

## Where to go next

- [Enter a tenant](enter-a-tenant.md): works inside it.
- [List tenants](list-tenants.md): shows the tenants.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
