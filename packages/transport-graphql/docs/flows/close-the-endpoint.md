# Close the endpoint

<!-- page: template=flow-page/1 head=a1eff492 -->

When the host stops, the endpoint refuses every further request and waits for the requests in flight until they settle or the deadline aborts.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:18-25, packages/transport-graphql/src/mount/mount-graphql.ts:67-85 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md).

## Diagram

```mermaid
flowchart TD
  START(["The host closes the endpoint"])
  S1["Set the closing flag"]
  S2[["Answer a GraphQL request"]]
  S3["Gather the requests in flight"]
  S4{"Which comes first?"}
  E1(["E1: done"])
  E2(["E2: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"requests settle"| E1
  S4 -->|"deadline aborts"| E2
  click S2 href "answer-a-graphql-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class S2 link
```

Links in the diagram: [Answer a GraphQL request](answer-a-graphql-request.md).

## Endings

| End | Result | When                                                                  | The caller receives                                                  | Proved by                                                                                                                                                                                                                                              |
| --- | ------ | --------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `done` | Every request in flight has settled, with an answer or with an error. | The close call returns. The listener on the deadline is removed.     | [shutdown.test.ts](../../test/shutdown.test.ts): "after close starts a request answers unavailable and close waits for requests in flight"; [shutdown.test.ts](../../test/shutdown.test.ts): "close leaves no listener on a deadline that never fires" |
| E2  | `done` | The deadline aborts first, or was aborted already.                    | The close call returns; requests still in flight are not waited for. | `packages/transport-graphql/src/mount/mount-graphql.ts:72-83`                                                                                                                                                                                          |

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:70-83, packages/transport-graphql/src/mount/mount-graphql.ts:72-78, packages/transport-graphql/test/shutdown.test.ts:9, packages/transport-graphql/test/shutdown.test.ts:38 -->

## Steps

- **S1** From the first line of `close`, every further request is refused before any other step.
- **S2** A refused request gets `core.unavailable` 503 with `Retry-After: 1`, as the linked page lists.
- **S3** The handler keeps the requests in flight in a set, and each request leaves it when it settles. `close` waits for all of them, whatever their result.
- **S4** The deadline is a signal of the host. The wait ends with the first of the two, and the listener on the signal is always removed.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:69, packages/transport-graphql/src/mount/mount-graphql.ts:44-52, packages/transport-graphql/src/mount/mount-graphql.ts:42, packages/transport-graphql/src/mount/mount-graphql.ts:53-59, packages/transport-graphql/src/mount/mount-graphql.ts:70-83 -->

## Settings and limits

`Retry-After` is `1` second on a refusal while the endpoint closes.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:46 -->

## Where to go next

- [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md): where the handle that closes the endpoint is made.
- [Answer a GraphQL request](answer-a-graphql-request.md): the refusal of a request while the endpoint closes.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
