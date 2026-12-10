# Close the broadcast

<!-- page: template=flow-page/1 head=a1eff492 -->

The adapter closes the broadcast: every open subscription ends without an error, both sessions end, and the wait is bound by a deadline.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:224-241 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Close the adapter](close-the-adapter.md), [Publish a broadcast](publish-a-broadcast.md), [Subscribe to a broadcast](subscribe-to-a-broadcast.md).

## Diagram

```mermaid
flowchart TD
  START(["The adapter closes the broadcast"])
  S1["Mark the broadcast closed"]
  S2["End every open subscription"]
  S3["End the listen session and the sender"]
  S4{"Sessions ended before the deadline?"}
  E1(["E1: done"])
  E2(["E2: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| E1
  S4 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                         | The caller receives                                                                             | Proved by                                                                                                                            |
| --- | ------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `done` | The sessions end before the deadline.        | No HTTP answer; each subscriber's iterable ends with no error.                                  | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "an aborted signal and close end the iterable without an error" |
| E2  | `done` | The sessions do not end within `deadlineMs`. | No HTTP answer; a warning "postgres broadcast: the sessions did not close before the deadline". | `packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:238-240`                                                       |

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:226-240, packages/adapter-postgres/test/broadcast.postgres.test.ts:53 -->

## Steps

- **S1** After this step a valid publish is rejected with `core.unavailable` ("The broadcast is closed."), and a subscribe returns an iterable that ends at once.
- **S2** Each iterable ends and drops its queued payloads. A loss of the session after the close raises no error.
- **S3** The `LISTEN` session and the sender connection end together. A session that never opened is skipped. A publish in flight resolves once it was sent, or rejects with `core.unavailable`, which may come after the notification was sent.
- **S4** The wait ends at the deadline.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:227, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:192, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:212-215, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:228, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:39-46, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:181-182, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:229-237, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:115-121, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:238 -->

## Settings and limits

- `deadlineMs`: argument of the close, in milliseconds; how long the close waits for both sessions.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:226, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:238 -->

## Where to go next

- [Close the adapter](close-the-adapter.md): the pool and the change feed close with the broadcast.
- [Publish a broadcast](publish-a-broadcast.md): a publish after the close is refused.
- [Subscribe to a broadcast](subscribe-to-a-broadcast.md): a subscribe after the close ends at once.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
