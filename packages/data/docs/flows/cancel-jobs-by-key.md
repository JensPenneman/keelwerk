# Cancel jobs by key

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller cancels the queued jobs of a key in a queue and learns how many it cancelled; each leaves a `cancelled` history row.

<!-- src: packages/data/src/sql/sql-job-store.ts:266-270, packages/data/src/sql/sql-job-cancel.ts:47-141 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Apply the key of a job](apply-the-key-of-a-job.md), [Enqueue a job](enqueue-a-job.md), [Purge jobs of principals](purge-jobs-of-principals.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller cancels jobs by key"])
  S1{"Unit is writable?"}
  S2["Lock the key in every lane"]
  S3["Delete the jobs and write history"]
  S4["Settle lanes and running slots"]
  S5{"Any job cancelled?"}
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| E2
  S5 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result          | When                                             | The caller receives                                                                                                                    | Proved by                                                                                                                                                                                                               |
| --- | --------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The unit is read-only.                           | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                                            | `packages/data/src/sql/sql-job-store.ts:267`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                                                                                       |
| E2  | `ok`            | No queued job holds the key in the unit's reach. | The count `0`; nothing is changed.                                                                                                     | `packages/data/src/sql/sql-job-store.ts:268-269`                                                                                                                                                                        |
| E3  | `ok`            | At least one job is cancelled.                   | The count of cancelled jobs. Their history rows hold no input; a running job is left to finish, except in the timers and hooks queues. | [job-keys.test.ts](../../test/job-keys.test.ts): "cancel removes the pending jobs of a key, counts them, and leaves history"; [job-keys.test.ts](../../test/job-keys.test.ts): "a namespace unit cancels across scopes" |

<!-- src: packages/data/src/sql/sql-job-store.ts:267-269, packages/data/src/sql/sql-job-cancel.ts:54-141, packages/data/test/job-keys.test.ts:166, packages/data/test/job-keys.test.ts:198 -->

## Steps

- **S1** The write check comes first.
- **S2** The FIFO lanes of the key are read, their advisory locks taken in one order, and the lanes read again until none is new.
- **S3** Queued jobs of the key (`scheduled`, `available`, `waiting`) are deleted, and for the timers and hooks queues the running job too. A namespace-scope unit cancels across scopes; any other unit only its own.
- **S4** An `available` job leaves its lane's `enqueued` count. A deleted running job gives back its lane `done` slot and its group slot at the commit, and its worker's completion answers a lost lease.
- **S5** The store answers the number of deleted jobs.

<!-- src: packages/data/src/sql/sql-job-cancel.ts:54-141, packages/data/src/sql/sql-job-delete-under-key-locks.ts:13-29, packages/data/src/sql/sql-job-store.ts:268-269 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-cancel.ts:54-141, packages/data/src/sql/sql-job-delete-under-key-locks.ts:13-29, packages/data/src/sql/sql-job-store.ts:268-269 -->

## Where to go next

- [Complete a job](complete-a-job.md): a worker whose running job was cancelled gets a lost lease.
- [Enqueue a job](enqueue-a-job.md): a replace cancels the queued job of the key.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
