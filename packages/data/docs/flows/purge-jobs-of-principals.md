# Purge jobs of principals

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure removes the queued action jobs of given principals from given queues; each leaves a `cancelled` history row and the call answers what the jobs ran.

<!-- src: packages/data/src/sql/sql-job-store.ts:115-120, packages/data/src/sql/sql-job-purge.ts:37-101 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An erasure purges jobs of principals"])
  S1{"Unit is writable?"}
  S2{"Principals and queues both given?"}
  S3["Lock the jobs' FIFO keys"]
  S4["Delete the jobs and write history"]
  S5["Settle lanes and release next jobs"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> S5
  S5 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result          | When                                                   | The caller receives                                                                                              | Proved by                                                                                                                                                                                                                                                                                                                |
| --- | --------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.internal` | The unit is read-only.                                 | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                      | `packages/data/src/sql/sql-job-store.ts:116`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                                                                                                                                                                                        |
| E2  | `ok`            | The list of principals or the list of queues is empty. | An empty list; nothing is written.                                                                               | `packages/data/src/sql/sql-job-store.ts:117`                                                                                                                                                                                                                                                                             |
| E3  | `ok`            | The delete ran.                                        | The purged jobs, each as its queue and what it ran. A dead job is deleted and keeps only its `dead` history row. | [pglite-job-purge.test.ts](../../test/pglite-job-purge.test.ts): "a queued, a scheduled and a waiting job each leave one `cancelled` row without input or error"; [pglite-job-purge.test.ts](../../test/pglite-job-purge.test.ts): "a dead job of the principal is deleted and keeps only the `dead` row it already had" |

<!-- src: packages/data/src/sql/sql-job-store.ts:116-119, packages/data/src/sql/sql-job-purge.ts:45-100, packages/data/test/pglite-job-purge.test.ts:31, packages/data/test/pglite-job-purge.test.ts:58 -->

## Steps

- **S1** The write check comes first.
- **S2** With no principal or no queue the call answers at once.
- **S3** The advisory locks of the FIFO keys of the matching jobs are taken in one order, and the keys are read again until none is new.
- **S4** Jobs of the unit's scope with kind `action`, a state other than `running`, a queue in the list and a principal in the list are deleted. The erasure action itself is kept.
- **S5** An `available` job leaves its lane count. The next job of a key whose head left is released.

<!-- src: packages/data/src/sql/sql-job-purge.ts:45-100, packages/data/src/sql/sql-job-delete-under-key-locks.ts:13-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-purge.ts:45-100, packages/data/src/sql/sql-job-delete-under-key-locks.ts:13-29 -->

## Where to go next

- [Cancel jobs by key](cancel-jobs-by-key.md): another way to remove queued jobs.
- [Read the kept jobs of principals](read-the-kept-jobs-of-principals.md): the read that follows the purge in the same unit.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
