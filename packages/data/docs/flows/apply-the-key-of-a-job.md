# Apply the key of a job

<!-- page: template=flow-page/1 head=a1eff492 -->

An enqueue with a key finds the queued job of that key and keeps it, merges into it, replaces it or lets the new job follow it.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:76-121 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Enqueue a job](enqueue-a-job.md), [Check a job key](check-a-job-key.md).

## Diagram

```mermaid
flowchart TD
  START(["An enqueue with a job key"])
  S1["Lock the key of the lane"]
  S2{"onConflict is append?"}
  S3["Find the queued job"]
  S4{"A queued job found?"}
  S5{"onConflict is keep?"}
  S6{"onConflict is coalesce?"}
  S7{"Reaction job already ahead?"}
  S8["Cancel the queued job"]
  E1(["E1: continues"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"yes"| E2
  S5 -->|"no"| S6
  S6 -->|"yes"| E3
  S6 -->|"no"| S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2,E3,E4 ok
```

## Endings

| End | Result      | When                                                                                                          | The caller receives                                                                                                | Proved by                                                                                                                                             |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `continues` | No queued job is looked up or found, or the queued job is cancelled.                                          | The enqueue goes on and inserts the new job; a cancelled job leaves a `cancelled` history row.                     | [job-keys.test.ts](../../test/job-keys.test.ts): "replace swaps the pending job for the new one, writes a cancelled history row, and fixes the count" |
| E2  | `ok`        | The key rule is `keep`.                                                                                       | The id of the queued job, as a string; nothing else is written.                                                    | [job-keys.test.ts](../../test/job-keys.test.ts): "keep leaves the pending job and returns its id"                                                     |
| E3  | `ok`        | The key rule is `coalesce`.                                                                                   | The id of the queued job, which keeps the earlier run time of the two; it turns `available` when that time is due. | [job-keys.test.ts](../../test/job-keys.test.ts): "coalesce keeps one job and moves its time to the earliest, counting it when it falls due"           |
| E4  | `ok`        | The queue is the reaction queue and the queued job is at the same log position as the new job or ahead of it. | The id of the queued job, as a string.                                                                             | `packages/data/src/sql/sql-job-enqueue.ts:109-115`                                                                                                    |

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:80-82, packages/data/src/sql/sql-job-enqueue.ts:89-120, packages/data/test/job-keys.test.ts:35, packages/data/test/job-keys.test.ts:46, packages/data/test/job-keys.test.ts:88 -->

## Steps

- **S1** The advisory lock of the key in its lane is taken first, so two enqueues of one key take turns.
- **S2** `append` looks nothing up: the new job joins the key's FIFO when the queue orders by key.
- **S3** The first queued job of the key in the lane is selected and locked; queued means `scheduled`, `available` or `waiting`.
- **S4** A running job is not queued, so it does not count.
- **S5** `keep` returns the found id.
- **S6** `coalesce` moves the found job to the earlier run time; a `scheduled` job that is due becomes `available` and counts on its lane.
- **S7** Only a reaction job holds a position of the log; the check needs both positions.
- **S8** Any other rule replaces: the found job is cancelled; when it was not `waiting` and the queue orders by key, the next job of the key is released.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:77-120, packages/data/src/sql/sql-job-cancel.ts:47-141, packages/data/src/sql/sql-job-release.ts:20-41 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:77-120, packages/data/src/sql/sql-job-cancel.ts:47-141, packages/data/src/sql/sql-job-release.ts:20-41 -->

## Where to go next

- [Enqueue a job](enqueue-a-job.md): the flow that calls this one.
- [Cancel jobs by key](cancel-jobs-by-key.md): the cancel the replace path uses for ids.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
