# Stop a PostgreSQL container

<!-- page: template=flow-page/1 head=a1eff492 -->

A test stops its container; the stop fails when a client connection is still open or when the deadlock counter moved other than declared.

<!-- src: packages/testing/src/postgres/start-postgres.ts:94-118, packages/testing/src/postgres/running-postgres.ts:11-19 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Start a PostgreSQL container](start-a-postgresql-container.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls stop on the container"])
  S1{"Is a client connection still open?"}
  S2["Read the counter and stop the container"]
  S3{"Did the container stop?"}
  S4{"Is the deadlock check on?"}
  S5{"Declared deadlocks and several checked containers?"}
  S6{"Did the counter move as declared?"}
  E1(["E1: refused at set-up"])
  E2(["E2: passed through"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E5
  S4 -->|"yes"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result              | When                                                                                                        | The caller receives                                                                                                                              | Proved by                                                 |
| --- | ------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| E1  | `refused at set-up` | A listing that started after the grace still shows a client connection of the test; the container stays up. | An `Error` that names each connection, then "The container" and its id "was not stopped; the reaper removes it when this process exits."         | `packages/testing/src/postgres/start-postgres.ts:100`     |
| E2  | `passed through`    | Reading the counter or stopping the container fails.                                                        | The error of that step, unchanged.                                                                                                               | `packages/testing/src/postgres/start-postgres.ts:105-106` |
| E3  | `refused at set-up` | The file declared deadlocks and started more than one container with the deadlock check.                    | An `Error`: "The test file declared deadlocks and starts more than one container with the deadlock check", and to opt one out or split the file. | `packages/testing/src/postgres/start-postgres.ts:111-114` |
| E4  | `refused at set-up` | The counter moved by another number than the file declared for this container.                              | An `Error`: "The test file moved the PostgreSQL deadlock counter by" the moved number "and declared" the declared number.                        | `packages/testing/src/postgres/start-postgres.ts:116`     |
| E5  | `ok`                | The container stopped and the counter rule held, or the check is off.                                       | `stop` resolves with no value; the container is gone.                                                                                            | `packages/testing/src/postgres/start-postgres.ts:106-117` |

<!-- src: packages/testing/src/postgres/start-postgres.ts:94-118, packages/testing/src/postgres/assert-connections-closed.ts:33-36, packages/testing/src/postgres/assert-deadlocks-declared.ts:6-13, packages/testing/test/connections-closed.postgres.test.ts:94, packages/testing/test/start-postgres.postgres.test.ts:108, packages/testing/test/start-postgres.postgres.test.ts:77, packages/testing/test/start-postgres.postgres.test.ts:98 -->

## Steps

- **S1** The server lists the client backends; the check waits for an empty listing and fails only on a listing that started after the grace of 2000 milliseconds.
- **S2** The deadlock counter, the sum of `pg_stat_database.deadlocks`, is read before the container goes down; the container stops either way.
- **S3** A container that does not stop gives its error.
- **S4** A container started with `checkDeadlocks: false` skips the counter rule.
- **S5** One declaration belongs to a file, so it cannot be charged to one of several checked containers.
- **S6** The counter must have moved by exactly the deadlocks that cases declared since this container started.

<!-- src: packages/testing/src/postgres/start-postgres.ts:94-117, packages/testing/src/postgres/assert-connections-closed.ts:22-36, packages/testing/src/postgres/wait-for-empty-listing.ts:24-37 -->

## Settings and limits

- The grace for open connections: `2000` milliseconds, listed every `100` milliseconds; a listing that starts after it decides.

<!-- src: packages/testing/src/postgres/assert-connections-closed.ts:6, packages/testing/src/postgres/assert-connections-closed.ts:22-25 -->

## Where to go next

- [Declare deadlocks](declare-deadlocks.md): a case that provokes deadlocks says how many.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
