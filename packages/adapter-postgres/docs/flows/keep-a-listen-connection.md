# Keep a listen connection

<!-- page: template=flow-page/1 head=a1eff492 -->

The change feed, the workers' wake-ups and the broadcast each hold one `LISTEN` session; a lost session is opened again after a growing pause.

<!-- src: packages/adapter-postgres/src/listen-connection.ts:36-151 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Read event wake-ups](read-event-wake-ups.md), [Read job wake-ups](read-job-wake-ups.md), [Subscribe to a broadcast](subscribe-to-a-broadcast.md).

## Diagram

```mermaid
flowchart TD
  START(["A feed or broadcast opens a session"])
  S1{"Channel is a lower-case identifier?"}
  S2["Open a client and run LISTEN"]
  S3{"LISTEN answered?"}
  S4["Report listening and start the heartbeat"]
  S5{"Session stays up?"}
  S6["Report the loss and pick a pause"]
  S7{"Closed meanwhile?"}
  E1(["E1: refused at set-up"])
  E2(["E2: done"])
  E4(["E4: left for next run"])
  E3(["E3: stopped at shutdown"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S6
  S4 --> S5
  S5 -->|"yes"| E2
  S5 -->|"no"| S6
  S5 -->|"closed by caller"| E3
  S6 --> S7
  S7 -->|"yes"| E3
  S7 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class E4,E3 neutral
```

## Endings

| End | Result                | When                                                                                   | The caller receives                                                                                                              | Proved by                                                                                                                                                                                                                                                                                                                                 |
| --- | --------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up`   | The channel is not lower-case letters, digits and underscores, or starts with a digit. | A thrown TypeError: "a listen channel is a lower-case identifier".                                                               | `packages/adapter-postgres/src/listen-connection.ts:48-49`                                                                                                                                                                                                                                                                                |
| E2  | `done`                | `LISTEN` is answered and the session stays up.                                         | No HTTP answer; every notification of the channel reaches the owner's handler.                                                   | [listen-connection-order.test.ts](../../src/listen-connection-order.test.ts): "a session says it is listening only after its LISTEN has been answered, never before"                                                                                                                                                                      |
| E3  | `stopped at shutdown` | The owner closes the session, or closes it while a pause runs.                         | No HTTP answer; the client ends and no further attempt is made.                                                                  | `packages/adapter-postgres/src/listen-connection.ts:141-149`                                                                                                                                                                                                                                                                              |
| E4  | `left for next run`   | The connection or `LISTEN` fails, or a session is lost, and the session is not closed. | No HTTP answer; a warning "postgres listener: the connection was lost" with the message; the next attempt follows after a pause. | [listen-connection.test.ts](../../src/listen-connection.test.ts): "a listen session that cannot reconnect waits one second, then two, then four, with the draw at one half"; [listen-loss.postgres.test.ts](../../test/listen-loss.postgres.test.ts): "kw_events: the session opens again and a notification after that wakes the reader" |

<!-- src: packages/adapter-postgres/src/listen-connection.ts:47-49, packages/adapter-postgres/src/listen-connection.ts:126-136, packages/adapter-postgres/src/listen-connection.ts:63-81, packages/adapter-postgres/src/listen-connection.ts:139-149, packages/adapter-postgres/src/listen-connection-order.test.ts:38, packages/adapter-postgres/src/listen-connection.test.ts:16, packages/adapter-postgres/test/listen-loss.postgres.test.ts:111 -->

## Steps

- **S1** The channel is `kw_events` for the change feed, `kw_jobs` for the workers and `kw_broadcast` for the broadcast.
- **S2** The session is its own connection, outside the pool, named `<applicationName>-listen` (the broadcast adds `-broadcast`). It sends TCP keep-alive probes after `10000` ms, because it never writes.
- **S3** The first attempt that fails is logged and treated as a loss. The call still returns its handle.
- **S4** The owner is told each time `LISTEN` succeeded, first time and every reopen. A success sets the count of failures in a row to 0. The broadcast also starts a heartbeat: `select 1` every `5000` ms, and a query that fails or takes over `3000` ms is a loss.
- **S5** A loss is a client error, the end of the connection, a failed heartbeat or a failed attempt.
- **S6** The dead client is ended, the owner's `onLost` is called, and the next attempt waits a pause that doubles with each failure in a row.
- **S7** A close during the pause cancels the next attempt.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:98-117, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:15, packages/adapter-postgres/src/listen-connection.ts:104-118, packages/adapter-postgres/src/listen-connection.ts:134-139, packages/adapter-postgres/src/listen-connection.ts:126-133, packages/adapter-postgres/src/listen-connection.ts:83-102, packages/adapter-postgres/src/listen-connection.ts:119-124, packages/adapter-postgres/src/listen-connection.ts:63-81, packages/adapter-postgres/src/listen-connection.ts:141-149 -->

## Settings and limits

- `connectionTimeoutMs`: setting, integer `1` or more, default `10000`; how long a new session may take to open.
- The pause before a reopen is `1000` ms after the first failure in a row, doubling up to a cap of `10000` ms, then a jitter of 20 % either way.
- The broadcast heartbeat runs every `5000` ms and waits `3000` ms for an answer.
- The url must reach a session: a direct connection or a session-mode pooler.

<!-- src: packages/adapter-postgres/src/postgres-options-schema.ts:31, packages/adapter-postgres/src/connection-timeout.ts:4-8, packages/core/src/runtime/background-retry-ms.ts:1-17, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:17, packages/adapter-postgres/src/listen-connection.ts:36-43 -->

## Where to go next

- [Read event wake-ups](read-event-wake-ups.md): polling recovers what a gap on `kw_events` lost.
- [Read job wake-ups](read-job-wake-ups.md): a reopen wakes every reader for every queue.
- [Subscribe to a broadcast](subscribe-to-a-broadcast.md): a loss ends every open subscription.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
