# Declare deadlocks

<!-- page: template=flow-page/1 head=a1eff492 -->

A test case that provokes deadlocks on purpose says how many deadlocks PostgreSQL ends, so the connection guard accepts them.

<!-- src: packages/testing/src/postgres/declare-deadlocks.ts:3-14 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Guard client connections](guard-client-connections.md).

## Diagram

```mermaid
flowchart TD
  START(["A test case calls declareDeadlocks"])
  S1{"Is the count a whole number of at least 1?"}
  S2["Add the count to the file's declarations"]
  E1(["E1: refused at set-up"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result              | When                                              | The caller receives                                                                                     | Proved by                                               |
| --- | ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| E1  | `refused at set-up` | `count` is not a whole number, or is less than 1. | An `Error`: "declareDeadlocks takes a whole number of at least 1, not" and the value; nothing is added. | `packages/testing/src/postgres/declare-deadlocks.ts:11` |
| E2  | `ok`                | `count` is a whole number of at least 1.          | `declareDeadlocks` returns no value; the count joins the declarations of the file.                      | `packages/testing/src/postgres/declare-deadlocks.ts:13` |

<!-- src: packages/testing/src/postgres/declare-deadlocks.ts:9-14, packages/testing/test/assert-deadlocks-declared.test.ts:26, packages/testing/test/assert-deadlocks-declared.test.ts:34 -->

## Steps

- **S1** `Number.isInteger` must hold and the count must not be below `1`.
- **S2** The declarations of a file add up; the connection guard reads them and empties them, and a container stop reads the share declared since it started.

<!-- src: packages/testing/src/postgres/declare-deadlocks.ts:10-13, packages/testing/src/postgres/declared-deadlocks.ts:7 -->

## Settings and limits

- At least `1` deadlock per call; a file may call it more than once.

<!-- src: packages/testing/src/postgres/declare-deadlocks.ts:10 -->

## Where to go next

- [Stop a PostgreSQL container](stop-a-postgresql-container.md): checks the same count for one container.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
