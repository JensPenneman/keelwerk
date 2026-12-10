# Look up a backend id

<!-- page: template=flow-page/1 head=a1eff492 -->

A command that sends a backend name finds the backend's id first, because request headers carry ids only.

<!-- src: packages/cli/src/connections/backend-id-of.ts:5-26 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open a connection](open-a-connection.md), [List tenants](list-tenants.md).

## Diagram

```mermaid
flowchart TD
  START(["A command has a backend reference"])
  S1{"The reference starts with bknd_?"}
  S2["Query core.backend.query by name"]
  S3{"The deployment answers ok?"}
  S4{"A row has exactly that name?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: usage error exit 2"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E4 ok
  class E2,E3 err
```

## Endings

| End | Result           | When                               | The caller receives                                      | Proved by                                                                                                                                                                               |
| --- | ---------------- | ---------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`             | The reference starts with `bknd_`. | The reference as the id; nothing is sent.                | `packages/cli/src/connections/backend-id-of.ts:15`                                                                                                                                      |
| E2  | `passed through` | The deployment refuses the query.  | The error of the answer, with the exit code of its kind. | `packages/cli/src/connections/backend-id-of.ts:20`                                                                                                                                      |
| E3  | `usage error`    | No row has the name.               | Exit 2 and "No backend is named" with the name.          | [operator-socket.test.ts](../../test/operator-socket.test.ts): "backend list and tenant list read the control store through the socket"                                                 |
| E4  | `ok`             | A row has the name.                | The `id` of that row.                                    | [operator-socket.test.ts](../../test/operator-socket.test.ts): "call --tenant <id> --backend <name> sends the backend id: the right name is served, a wrong or unknown name is refused" |

<!-- src: packages/cli/src/connections/backend-id-of.ts:15-25, packages/cli/test/operator-socket.test.ts:53-87, packages/cli/test/operator-socket.test.ts:242, packages/cli/src/connections/backend-id-of.ts:24, packages/cli/src/connections/backend-id-of.ts:23-25 -->

## Steps

- **S1** A reference that starts with `bknd_` is a backend id and is taken as given.
- **S2** The query asks for one row with `filter: { name }`; names are unique.
- **S3** An answer that is not ok is handed on unchanged.
- **S4** The answer's rows are searched for the exact name.

<!-- src: packages/cli/src/connections/backend-id-of.ts:15-25 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/connections/backend-id-of.ts:10-26 -->

## Where to go next

- [Open a connection](open-a-connection.md): the socket link that uses the id.
- [List tenants](list-tenants.md): a command that filters by backend.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
