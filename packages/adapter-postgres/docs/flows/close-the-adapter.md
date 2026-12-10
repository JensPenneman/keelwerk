# Close the adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A deployment closes the adapter with a deadline; the change feed, the broadcast and the pool end together, and a deadline that passes is logged, never thrown.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:112-118, packages/adapter-postgres/src/create-postgres-instance.ts:152-179 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Create the adapter](create-the-adapter.md).

The three closes run together; the diagram lists them in turn.

## Diagram

```mermaid
flowchart TD
  START(["A deployment closes the adapter"])
  S1[["Close the change feed"]]
  S2[["Close the broadcast"]]
  S3["Take the pool out of use"]
  S4{"Adapter was connected?"}
  S5["End the pool"]
  S6{"Pool ended before the deadline?"}
  S7{"Ending raised an error?"}
  E1(["E1: nothing to do"])
  E4(["E4: done"])
  E3(["E3: done"])
  E2(["E2: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 -->|"yes"| E3
  S7 -->|"no"| E4
  click S1 href "close-the-change-feed.md"
  click S2 href "close-the-broadcast.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E3,E2 ok
  class E1 neutral
  class S1,S2 link
```

Links in the diagram: [Close the change feed](close-the-change-feed.md), [Close the broadcast](close-the-broadcast.md).

## Endings

| End | Result          | When                                                                  | The caller receives                                                                                                       | Proved by                                                                                                                                                                                                                                           |
| --- | --------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The adapter has no pool: it never connected, or it is closed already. | No HTTP answer; the pool needs nothing. The change feed and the broadcast still close.                                    | `packages/adapter-postgres/src/create-postgres-instance.ts:153-155`                                                                                                                                                                                 |
| E2  | `done`          | The pool does not end within `deadlineMs`.                            | No HTTP answer; a warning "the postgres pool did not close before its deadline".                                          | `packages/adapter-postgres/src/create-postgres-instance.ts:172-178`                                                                                                                                                                                 |
| E3  | `done`          | Ending the pool raises an error.                                      | No HTTP answer; a warning "the postgres pool failed to close" with the message.                                           | `packages/adapter-postgres/src/create-postgres-instance.ts:163-170`                                                                                                                                                                                 |
| E4  | `done`          | The pool ends before the deadline without an error.                   | No HTTP answer; the connections are gone, `health` answers "not connected" and a unit is refused with `core.unavailable`. | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a closed adapter is unavailable and unhealthy"; [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "an adapter closed before it ran a unit leaves no connection behind" |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:153-155, packages/adapter-postgres/src/create-postgres-instance.ts:160-178, packages/adapter-postgres/test/errors.postgres.test.ts:159, packages/adapter-postgres/test/errors.postgres.test.ts:173 -->

## Steps

- **S1** The change feed ends its readers and its connections, within the deadline.
- **S2** The broadcast ends its subscriptions and its sessions, within the deadline.
- **S3** The adapter forgets its pool at once, so a unit that starts during the close is refused with `core.unavailable`.
- **S4** A second close finds no pool and returns.
- **S5** The pool is ended here and nowhere else, so an adapter that never ran a unit leaves no connection behind.
- **S6** The wait is `deadlineMs` milliseconds. The deadline timer is cleared when the wait ends.
- **S7** An error from the pool is logged and does not reject the close.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:112-118, packages/adapter-postgres/src/create-postgres-instance.ts:153-155, packages/adapter-postgres/src/create-postgres-instance.ts:156-161, packages/adapter-postgres/src/create-postgres-instance.ts:161-177, packages/adapter-postgres/src/create-postgres-instance.ts:163-170 -->

## Settings and limits

- `deadlineMs`: argument of the close, in milliseconds; the time each of the three closes waits before it logs a warning and returns.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:112-117, packages/adapter-postgres/src/create-postgres-instance.ts:152 -->

## Where to go next

- [Close the change feed](close-the-change-feed.md): readers and connections of the change feed end.
- [Close the broadcast](close-the-broadcast.md): subscriptions and sessions of the broadcast end.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
