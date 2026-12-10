# Guard client connections

<!-- page: template=flow-page/1 head=a1eff492 -->

A project setup file registers a guard that fails each PostgreSQL test file that leaves a client connection open or moves the deadlock counter without declaring it.

<!-- src: packages/testing/src/postgres/guard-client-connections.ts:19-47 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A setup file calls guardClientConnections"])
  S1["Register beforeAll and afterAll"]
  S2{"Do the recordings succeed?"}
  S3[["Declare deadlocks"]]
  S4{"Is a new connection still open after the grace?"}
  S5{"Did the counter move as declared?"}
  E1(["E1: passed through"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  click S3 href "declare-deadlocks.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S3 link
```

Links in the diagram: [Declare deadlocks](declare-deadlocks.md).

## Endings

| End | Result              | When                                                                                                            | The caller receives                                                                                                                           | Proved by                                                         |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| E1  | `passed through`    | Listing the connections or reading the deadlock counter fails in the hook before the cases.                     | The error of the listing or the reading, unchanged: the hook fails.                                                                           | `packages/testing/src/postgres/guard-client-connections.ts:35-39` |
| E2  | `refused at set-up` | A client connection that was not open before the file is still shown by a listing that started after the grace. | An `Error`: "The test file left", the number of connections, "PostgreSQL connection(s) open:" and for each its pid, name, database and state. | `packages/testing/src/postgres/guard-client-connections.ts:41`    |
| E3  | `refused at set-up` | The cluster's deadlock counter moved by another number than the file declared.                                  | An `Error`: "The test file moved the PostgreSQL deadlock counter by" the moved number "and declared" the declared number.                     | `packages/testing/src/postgres/guard-client-connections.ts:45`    |
| E4  | `ok`                | No new connection is left and the counter moved by the declared number, none included.                          | The hook passes and the declaration count returns to `0`.                                                                                     | `packages/testing/src/postgres/guard-client-connections.ts:40-46` |

<!-- src: packages/testing/src/postgres/guard-client-connections.ts:35-39, packages/testing/src/postgres/guard-client-connections.ts:40-46, packages/testing/src/postgres/assert-connections-closed.ts:33-36, packages/testing/src/postgres/assert-deadlocks-declared.ts:6-13, packages/testing/test/connections-closed.postgres.test.ts:94, packages/testing/test/assert-deadlocks-declared.test.ts:11, packages/testing/test/assert-deadlocks-declared.test.ts:15, packages/testing/test/deadlock-count.postgres.test.ts:15 -->

## Steps

- **S1** The setup file calls it once with the cluster, so every test file of the project gets the two hooks. The after hook runs last among the after hooks of the file.
- **S2** The hook before the cases empties the declaration count, lists the connections that are already open (the baseline) and reads the counter of the cluster.
- **S3** The cases of the file declare the deadlocks they provoke on purpose.
- **S4** After the cases the guard waits for the server to show no client backend outside the baseline; it fails only on a listing that began after the grace.
- **S5** The counter is read after the check of the connections, because a backend writes its counters before it leaves. A file that moved it by exactly what it declared passes.

<!-- src: packages/testing/src/postgres/guard-client-connections.ts:35-46, packages/testing/src/postgres/wait-for-empty-listing.ts:24-37 -->

## Settings and limits

- `timeoutMs`: option, milliseconds, default `2000`; the grace the backends of an ended pool or client get to be gone. A failure rests only on a listing that started after it.
- The listing repeats every `100` milliseconds; the hook after the cases may take `timeoutMs` plus `30000` milliseconds.

<!-- src: packages/testing/src/postgres/guard-client-connections.ts:17, packages/testing/src/postgres/guard-client-connections.ts:32, packages/testing/src/postgres/guard-client-connections.ts:46, packages/testing/src/postgres/assert-connections-closed.ts:6 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
