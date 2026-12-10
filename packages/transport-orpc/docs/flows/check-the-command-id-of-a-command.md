# Check the command id of a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A command takes the id of its call from the `Idempotency-Key` header, or gets a new one when the header is absent.

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:23-34, packages/transport-orpc/src/router/invoke-procedure.ts:76 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md), [Call a query or command](call-a-query-or-command.md).

## Diagram

```mermaid
flowchart TD
  START(["A command procedure runs"])
  S1{"Idempotency-Key is present?"}
  S2{"Key is not in the reserved form?"}
  S3{"Key is a UUID v4, v7 or a ULID?"}
  S4["Use a new UUID v7"]
  E1(["E1: core.command_id_reserved 422"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| S4
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 err
  class E3 neutral
```

## Endings

| End | Result                     | When                                                                        | The caller receives                                                   | Proved by                                                                                                                                       |
| --- | -------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.command_id_reserved` | The key begins with the prefix `kernel:`, which is reserved for the kernel. | 422 with an issue on `commandId`.                                     | none                                                                                                                                            |
| E2  | `core.malformed_request`   | The key is no UUID of version 4 or 7 and no ULID.                           | 400: "Idempotency-Key: Expected a UUID of version 4 or 7, or a ULID." | none                                                                                                                                            |
| E3  | `continues`                | The key is valid, or the header is absent and a new id is made.             | The call goes on to the common steps with this command id.            | [response-facts.test.ts](../../test/response-facts.test.ts): "prefer respond-async answers 202, names the preference and echoes the command id" |

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:25-33, packages/core/src/ids/refuse-reserved-command-id.ts:11-18, packages/transport-orpc/src/router/invoke-procedure.ts:76, packages/transport-orpc/test/response-facts.test.ts:43 -->

## Steps

- **S1** The header value is trimmed of spaces.
- **S2** The reserved form is the prefix `kernel:`.
- **S3** The accepted forms are a UUID of version 4 or 7, and a ULID.
- **S4** The new id is a UUID of version 7; a query gets no command id.

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:24-34, packages/transport-orpc/src/router/invoke-procedure.ts:76, packages/core/src/ids/refuse-reserved-command-id.ts:12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:23-34 -->

## Where to go next

- [Call a query or command](call-a-query-or-command.md): the call goes on to the invoker.
- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
