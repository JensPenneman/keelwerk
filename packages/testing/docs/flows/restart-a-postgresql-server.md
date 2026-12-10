# Restart a PostgreSQL server

<!-- page: template=flow-page/1 head=a1eff492 -->

A test stops the server of a restartable container and starts it again on the same data and port, and the restart must not reset the deadlock counter.

<!-- src: packages/testing/src/postgres/restart-controls.ts:12-46, packages/testing/src/postgres/restartable-postgres.ts:3-21 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Start a PostgreSQL container](start-a-postgresql-container.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls stopServer and startServer"])
  S1["Read the deadlock counter"]
  S2{"Does the fast stop succeed?"}
  S3{"Does the start succeed?"}
  S4{"Did the counter stay or grow?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result              | When                                                                         | The caller receives                                                                                              | Proved by                                                                                                         |
| --- | ------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | Reading the counter fails, or `pg_ctl stop` ends with a non-zero code.       | An `Error`: "reading the deadlock counter failed:" or "stopping the server failed:", with the output.            | `packages/testing/src/postgres/restart-controls.ts:7-10`; `packages/testing/src/postgres/deadlock-count.ts:23-25` |
| E2  | `refused at set-up` | `pg_ctl start` ends with a non-zero code.                                    | An `Error`: "starting the server failed:" and the output.                                                        | `packages/testing/src/postgres/restart-controls.ts:7-10`                                                          |
| E3  | `refused at set-up` | The counter read after the start is lower than the one read before the stop. | An `Error`: "The deadlock counter fell from" the old value "to" the new one, "across the restart of the server". | `packages/testing/src/postgres/assert-deadlocks-kept.ts:7`                                                        |
| E4  | `ok`                | The server stops, starts and the counter has not fallen.                     | `startServer` resolves when the server accepts connections; the data and the host port are the same.             | `packages/testing/src/postgres/restart-controls.ts:19-44`                                                         |

<!-- src: packages/testing/src/postgres/restart-controls.ts:7-10, packages/testing/src/postgres/restart-controls.ts:19-44, packages/testing/src/postgres/assert-deadlocks-kept.ts:5-11, packages/testing/test/assert-deadlocks-kept.test.ts:5, packages/testing/test/start-postgres-restart.postgres.test.ts:27, packages/testing/test/start-postgres-restart.postgres.test.ts:47, packages/testing/test/start-postgres-restart.postgres.test.ts:64 -->

## Steps

- **S1** `stopServer` reads the counter first; `startServer` compares with it.
- **S2** The server shuts down fast, so every connection ends; the call waits at most 60 seconds. The container and its tmpfs data stay.
- **S3** `startServer` starts the server on the same data with the server options, logs to a file in the container and waits at most 60 seconds.
- **S4** A counter that fell means the restart lost the statistics the deadlock rule reads. `stop` needs the server running, because it lists the connections through it.

<!-- src: packages/testing/src/postgres/restart-controls.ts:19-44, packages/testing/src/postgres/restartable-postgres.ts:9-20 -->

## Settings and limits

- The wait of `pg_ctl stop` and `pg_ctl start`: `60` seconds each.
- Server option `max_connections` `200`, set again at each start.

<!-- src: packages/testing/src/postgres/restart-controls.ts:26-27, packages/testing/src/postgres/restart-controls.ts:35-36, packages/testing/src/postgres/server-options.ts:5 -->

## Where to go next

- [Stop a PostgreSQL container](stop-a-postgresql-container.md): the checks when the container ends.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
