# Check the command id of a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A command carries the caller's `Idempotency-Key` as its command id; the kernel's reserved form and anything that is no id are refused.

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:42-52 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Call a query or command](call-a-query-or-command.md).

## Diagram

```mermaid
flowchart TD
  START(["A command procedure reads its command id"])
  S1{"Id starts with kernel:?"}
  S2{"Id is a UUID or a ULID?"}
  E1(["E1: core.command_id_reserved 400"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 err
  class E3 neutral
```

## Endings

| End | Result                     | When                                               | The caller receives                                                                             | Proved by                                                                                                                       |
| --- | -------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.command_id_reserved` | The key begins with the reserved prefix `kernel:`. | 400: "A command id may not start with \"kernel:\": that form is reserved for the kernel."       | [streams.test.ts](../../test/streams.test.ts): "a key that is no command id is refused, the kernel form too"                    |
| E2  | `core.malformed_request`   | The key is no UUID of version 4 or 7, and no ULID. | 400 with an issue at `headers.idempotency-key`: "Expected a UUID of version 4 or 7, or a ULID." | [streams.test.ts](../../test/streams.test.ts): "a key that is no command id is refused, the kernel form too"                    |
| E3  | `continues`                | The key is a valid id, or the caller sent none.    | Nothing yet; the call goes on to the common steps.                                              | [streams.test.ts](../../test/streams.test.ts): "a one-call command answers keelwerk-command-id and its replay the same outcome" |

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:42-52, packages/core/src/ids/refuse-reserved-command-id.ts:13-18, packages/transport-trpc/test/streams.test.ts:186, packages/transport-trpc/test/streams.test.ts:165 -->

## Steps

- **S1** The reserved form is refused before the grammar of a caller's id applies.
- **S2** An absent key passes; the call then uses a generated UUID version 7 and answers it in `Keelwerk-Command-Id`.

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:42-52, packages/transport-trpc/src/mount/trpc-response-meta.ts:9-19 -->

## Settings and limits

- Accepted `Idempotency-Key` forms: UUID version 4 or 7, or ULID.

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:43-44 -->

## Where to go next

- [Call a query or command](call-a-query-or-command.md): the call that carries the command id.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
