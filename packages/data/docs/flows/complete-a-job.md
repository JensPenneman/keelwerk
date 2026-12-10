# Complete a job

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker ends an attempt of a job it holds the lease of; the job is removed, rescheduled or kept as a dead letter, and the call answers whether the lease held.

<!-- src: packages/data/src/sql/sql-job-store.ts:250-253, packages/data/src/sql/sql-job-complete.ts:27-93 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Cancel jobs by key](cancel-jobs-by-key.md), [Enqueue a job](enqueue-a-job.md), [Purge job history](purge-job-history.md), [Release jobs](release-jobs.md), [Renew job leases](renew-job-leases.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker completes a job attempt"])
  S1{"Unit is writable?"}
  S2{"Job id is all digits?"}
  S3["Lock the FIFO head's key"]
  S4{"Worker still holds the lease?"}
  S5["Return slots at the commit"]
  S6{"Job ended under a FIFO key?"}
  S7["Release the key's next job"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| S7
  S6 -->|"no"| E4
  S7 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4 ok
  class E1 err
```

## Endings

| End | Result          | When                                                                                               | The caller receives                                                                                                                                             | Proved by                                                                                                                                                                                                                                                                                                                            |
| --- | --------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.internal` | The unit is read-only.                                                                             | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                                                                     | `packages/data/src/sql/sql-job-store.ts:251`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                                                                                                                                                                                                    |
| E2  | `ok`            | The job id is not a whole number written in digits.                                                | `false`; nothing is written.                                                                                                                                    | `packages/data/src/sql/sql-job-complete.ts:34`                                                                                                                                                                                                                                                                                       |
| E3  | `ok`            | No running row matches the attempt and worker: the lease was lost or the job is of another tenant. | `false`; nothing is written.                                                                                                                                    | [pglite-job-complete.test.ts](../../test/pglite-job-complete.test.ts): "a completion in the tenant unit of the job works; a unit of another tenant finds no lease"                                                                                                                                                                   |
| E4  | `ok`            | The attempt is completed.                                                                          | `true`. Success or failure removes the job and writes a history row; a retry sets the next run time and keeps the attempt count; a dead letter keeps the input. | [pglite-job-complete.test.ts](../../test/pglite-job-complete.test.ts): "success removes the job and writes history without input; the done counter moves at the commit"; [pglite-job-complete.test.ts](../../test/pglite-job-complete.test.ts): "retry reschedules at the given time, clears the worker and keeps the attempt count" |

<!-- src: packages/data/src/sql/sql-job-store.ts:251, packages/data/src/sql/sql-job-complete.ts:34, packages/data/src/sql/sql-job-complete.ts:59, packages/data/src/sql/sql-job-complete.ts:92, packages/data/test/pglite-job-complete.test.ts:35, packages/data/test/pglite-job-complete.test.ts:73, packages/data/test/pglite-job-complete.test.ts:89 -->

## Steps

- **S1** The write check comes first; a statement failure is mapped to a core error.
- **S2** The id must match digits.
- **S3** For an outcome other than a retry on a running FIFO head with a key, the advisory lock of its lane and key is taken before the row. A retry takes no lock.
- **S4** One statement matches the attempt, the worker and the unit's scope, applies the outcome and writes the history row.
- **S5** The lane's `done` count and the group's running slot return at the end of the unit; a rate-limited retry blocks the group until its `retryAfter` has passed. The queue is marked takeable.
- **S6** A retry keeps the head, so it releases nothing.
- **S7** The next `waiting` job of the key becomes `available` or `scheduled`.

<!-- src: packages/data/src/sql/sql-job-complete.ts:34-92, packages/data/src/sql/sql-job-release.ts:20-41 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-complete.ts:34-92, packages/data/src/sql/sql-job-release.ts:20-41 -->

## Where to go next

- [Take jobs](take-jobs.md): the worker took the attempt this flow ends.
- [Renew job leases](renew-job-leases.md): a worker keeps a lease alive before it completes.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
