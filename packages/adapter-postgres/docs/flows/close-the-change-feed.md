# Close the change feed

<!-- page: template=flow-page/1 head=a1eff492 -->

The adapter closes the change feed: readers end, pending wake-ups are sent and the connections end, each wait bound by one deadline.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:276-300 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Close the adapter](close-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["The adapter closes the change feed"])
  S1["Mark the feed closed and end the readers"]
  S2["Send what is pending and stop the notifiers"]
  S3{"Notifiers stopped before the deadline?"}
  S4["Log a warning about the notifiers"]
  S5["End the sender and the listen sessions"]
  S6{"Connections ended before the deadline?"}
  E1(["E1: done"])
  E2(["E2: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S5
  S3 -->|"no"| S4
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| E1
  S6 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                                                                                    | The caller receives                                                                           | Proved by                                                                                                                                        |
| --- | ------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `done` | The sender and the listen sessions end before the deadline.                                             | No HTTP answer; no connection stays open, and a wake or report that comes after does nothing. | [postgres-change-feed.test.ts](../../src/postgres-change-feed.test.ts): "a wake after close ends at once and opens no connection"                |
| E2  | `done` | The connections do not end before the deadline, which includes a time already used up by the notifiers. | No HTTP answer; a warning "postgres feed: the connections did not end before the deadline".   | [notifier.postgres.test.ts](../../test/notifier.postgres.test.ts): "a wake-up pending when a close with no deadline expires opens no connection" |

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:285-299, packages/adapter-postgres/src/postgres-change-feed.test.ts:36, packages/adapter-postgres/test/notifier.postgres.test.ts:269 -->

## Steps

- **S1** After this step `committed` and `readied` send nothing, and every stream of `wake` and `jobs` ends.
- **S2** Each notifier cancels its timer, waits for a send in flight and sends the wake-ups still pending. A notifier that never started is skipped.
- **S3** The wait for the notifiers ends at the deadline.
- **S4** The warning is "postgres feed: the notifier did not stop before its deadline". The close goes on; the connections still get the time that is left, which is none when the deadline has passed.
- **S5** The sender connection, the `LISTEN` session of the events and the one of the workers end together. A session that never opened is skipped, and a session whose opening failed is ignored.
- **S6** The wait for the connections ends at the same deadline, counted from the start of the close.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:277-279, packages/adapter-postgres/src/postgres-change-feed.ts:260-275, packages/adapter-postgres/src/notifier.ts:75-81, packages/adapter-postgres/src/postgres-change-feed.ts:279-284, packages/adapter-postgres/src/postgres-change-feed.ts:285-296, packages/adapter-postgres/src/within-deadline.ts:4-18, packages/adapter-postgres/src/postgres-change-feed.ts:297-299 -->

## Settings and limits

- `deadlineMs`: argument of the close, in milliseconds; one deadline for both waits, counted from the start of the close.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:276-280 -->

## Where to go next

- [Close the adapter](close-the-adapter.md): the pool and the broadcast close with the feed.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
