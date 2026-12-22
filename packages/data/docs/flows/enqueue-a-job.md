# Enqueue a job

<!-- page: template=flow-page/1 head=a1eff492 -->

A unit adds a job to a queue; the job is stored `available`, `scheduled` or `waiting`, and the unit answers its id.

<!-- src: packages/data/src/sql/sql-job-store.ts:81, packages/data/src/sql/sql-job-enqueue.ts:42-195 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Apply the key of a job](apply-the-key-of-a-job.md), [Cancel jobs by key](cancel-jobs-by-key.md), [Count queued jobs](count-queued-jobs.md), [Promote scheduled jobs](promote-scheduled-jobs.md), [Resolve the group of a job](resolve-the-group-of-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit enqueues a job"])
  S1{"Unit is writable?"}
  S2{"Job scope is the unit scope?"}
  S3{"Group scope is not deployment?"}
  S4{"Lane found or created?"}
  S5[["Apply the key of a job"]]
  S6{"Key page answered with a queued job?"}
  S7[["Resolve the group of a job"]]
  S8["Choose the state and insert"]
  S9{"Insert returned a row?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: thrown"])
  E5(["E5: ok 200"])
  E6(["E6: core.internal 500"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| E1
  S2 -->|"yes"| S3
  S2 -->|"no"| E2
  S3 -->|"yes"| S4
  S3 -->|"no"| E3
  S4 -->|"yes"| S5
  S4 -->|"no"| E4
  S5 --> S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 --> S8
  S8 --> S9
  S9 -->|"no"| E6
  S9 -->|"yes"| E7
  click S5 href "apply-the-key-of-a-job.md"
  click S7 href "resolve-the-group-of-a-job.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5,E7 ok
  class E1,E2,E3,E4,E6 err
  class S5,S7 link
```

Links in the diagram: [Apply the key of a job](apply-the-key-of-a-job.md), [Resolve the group of a job](resolve-the-group-of-a-job.md).

## Endings

| End | Result             | When                                                                                | The caller receives                                                                                                                                                                | Proved by                                                                                                                                                                                                                                                                       |
| --- | ------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`    | The unit is read-only.                                                              | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". Nothing is stored.                                                                                     | `packages/data/src/sql/sql-job-enqueue.ts:49`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                                                                                                                                              |
| E2  | `core.forbidden`   | The unit has namespace scope, or the job is of another scope than the unit.         | 403, a `KeelwerkError` of kind `forbidden`: "a job is enqueued in a unit of its own scope" with the unit and job scope levels, or "a namespace-scope unit reaches no scoped data". | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "a job of another scope is refused, so is any enqueue from a read-only or namespace unit"                                                                                                                                |
| E3  | `core.unsupported` | The job names a group of scope `deployment`.                                        | 422, a `KeelwerkError` of kind `unsupported`; the message says deployment-wide job groups arrive in M2.                                                                            | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "a job of another scope is refused, so is any enqueue from a read-only or namespace unit"                                                                                                                                |
| E4  | `thrown`           | The lane row the insert found is not there at the second read.                      | A plain `Error`: "a lane vanished between two reads".                                                                                                                              | `packages/data/src/sql/sql-job-lane.ts:69-71`                                                                                                                                                                                                                                   |
| E5  | `ok`               | The key of the job has a queued job that the key rule keeps, merges or finds newer. | The id of the queued job, as a string. No new job is stored.                                                                                                                       | [job-keys.test.ts](../../test/job-keys.test.ts): "keep leaves the pending job and returns its id"; [job-keys.test.ts](../../test/job-keys.test.ts): "coalesce keeps one job and moves its time to the earliest, counting it when it falls due"                                  |
| E6  | `core.internal`    | The insert returns no row.                                                          | 500, a `KeelwerkError` of kind `internal`: "the job insert answered nothing".                                                                                                      | `packages/data/src/sql/sql-job-enqueue.ts:171`                                                                                                                                                                                                                                  |
| E7  | `ok`               | The job is inserted.                                                                | The new job's id, as a string; the job is `available` when due, `scheduled` when its run time has not come and `waiting` behind a job of its key.                                  | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "a due job is available and counted at the tail; a later one is scheduled and not counted"; [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "every column of the spec is stored, the input and principal as JSON" |

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:49, packages/data/src/sql/sql-job-enqueue.ts:51-60, packages/data/src/sql/sql-job-enqueue.ts:171, packages/data/src/sql/sql-job-enqueue.ts:193, packages/data/src/sql/sql-job-lane.ts:69-71, packages/data/src/sql/sql-unit-context.ts:98-105, packages/data/src/sql/sql-unit-context.ts:114-116, packages/data/test/job-enqueue.test.ts:40, packages/data/test/job-enqueue.test.ts:93, packages/data/test/job-enqueue.test.ts:223, packages/data/test/job-keys.test.ts:35, packages/data/test/job-keys.test.ts:88 -->

## Steps

- **S1** The write check comes first.
- **S2** `checkLaneMembers` validates the lane members first. The unit's scope must equal the job's scope; a namespace-scope unit has no scope id and is refused here too.
- **S3** A group of scope `deployment` is refused.
- **S4** The lane is the row of the queue, capability set and priority. A new lane gets its `enqueued` and `done` counters; a changed cap or weight is written at the commit.
- **S5** The page "Apply the key of a job" runs when the job has a key. With no key the step passes.
- **S6** When that page answers with a queued job, its id is the answer.
- **S7** The page "Resolve the group of a job" runs when the job names a group; a changed group limit makes waiting jobs of every queue takeable.
- **S8** A job with `ordering` `fifo-per-key` and a job of its key that is not `dead` waits. Otherwise a job whose run time has come is `available`; any other is `scheduled`. The insert stores 23 columns.
- **S9** With a `queuedCap`, the commit tail counts the queue against it. An `available` job counts on its lane and the queue is marked takeable.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:49-51, packages/data/src/sql/sql-job-enqueue.ts:63-73, packages/data/src/sql/sql-job-enqueue.ts:122-193, packages/data/src/sql/sql-job-lane.ts:37-81 -->

## Settings and limits

- `laneCap` and `laneWeight`: members of the job, the lane's cap and weight; `weight` is 1 for a new lane without one.
- `heartbeatSeconds`: member of the job, default `10`; `cost`: default `1`; `ordering`: default `none`.
- `queuedCap`: member of the job; the commit tail refuses the queue above it.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:67-68, packages/data/src/sql/sql-job-enqueue.ts:157-163, packages/data/src/sql/sql-job-enqueue.ts:188, packages/data/src/sql/sql-job-lane.ts:66 -->

## Where to go next

- [Take jobs](take-jobs.md): a worker takes the job once it is available.
- [Complete a job](complete-a-job.md): a worker ends an attempt of the job.
- [Cancel jobs by key](cancel-jobs-by-key.md): a caller removes the queued jobs of a key.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
