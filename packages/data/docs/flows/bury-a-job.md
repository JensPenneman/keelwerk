# Bury a job

<!-- page: template=flow-page/1 head=e09f745c -->

A unit keeps a job as a dead letter with the error it died of; the reaction dispatcher does so at the depth bound.

<!-- src: packages/data/src/sql/sql-job-store.ts:82, packages/data/src/sql/sql-job-enqueue.ts:36-47, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:136-148 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Enqueue reaction jobs](../../../events/docs/flows/enqueue-reaction-jobs.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit buries a job"])
  S1{"Unit is writable?"}
  S2{"Job scope is the unit scope?"}
  S3{"Group scope is not deployment?"}
  S4{"Lane found or created?"}
  S5[["Resolve the group of a job, when the job names one"]]
  S6["Insert the job as dead"]
  S7{"Insert returned a row?"}
  S8["Write the dead history row"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: thrown"])
  E5(["E5: core.internal 500"])
  E6(["E6: ok 200"])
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
  S6 --> S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 --> E6
  click S5 href "resolve-the-group-of-a-job.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 err
  class S5 link
```

Links in the diagram: [Resolve the group of a job](resolve-the-group-of-a-job.md).

## Endings

| End | Result             | When                                                                        | The caller receives                                                                                                                                                                | Proved by                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`    | The unit is read-only.                                                      | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". Nothing is stored.                                                                                     | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "in a read-only unit replay, discard and bury throw"                                                                                                                                                                                                                                                           |
| E2  | `core.forbidden`   | The unit has namespace scope, or the job is of another scope than the unit. | 403, a `KeelwerkError` of kind `forbidden`: "a job is enqueued in a unit of its own scope" with the unit and job scope levels, or "a namespace-scope unit reaches no scoped data". | `packages/data/src/sql/sql-job-enqueue.ts:51-57`                                                                                                                                                                                                                                                                                                                                                              |
| E3  | `core.unsupported` | The job names a group of scope `deployment`.                                | 422, a `KeelwerkError` of kind `unsupported`; the message says deployment-wide job groups arrive in M2.                                                                            | `packages/data/src/sql/sql-job-enqueue.ts:58-60`                                                                                                                                                                                                                                                                                                                                                              |
| E4  | `thrown`           | The lane row the insert found is not there at the second read.              | A plain `Error`: "a lane vanished between two reads".                                                                                                                              | `packages/data/src/sql/sql-job-lane.ts:69-71`                                                                                                                                                                                                                                                                                                                                                                 |
| E5  | `core.internal`    | The insert returns no row.                                                  | 500, a `KeelwerkError` of kind `internal`: "the job insert answered nothing".                                                                                                      | `packages/data/src/sql/sql-job-enqueue.ts:171`                                                                                                                                                                                                                                                                                                                                                                |
| E6  | `ok`               | The job is stored as a dead letter.                                         | The new job's id, as a string; the job is `dead` and has run no attempt.                                                                                                           | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "bury keeps a dead row with attempt 0 and a dead history row with the error, queues nothing and takes nothing"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "bury ignores the key: a live job of the same key stays and the buried one is not its follower" |

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:49-60, packages/data/src/sql/sql-job-enqueue.ts:171, packages/data/src/sql/sql-job-enqueue.ts:185, packages/data/src/sql/sql-job-lane.ts:69-71, packages/data/src/sql/sql-unit-context.ts:98-105, packages/data/src/sql/sql-unit-context.ts:114-116, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:161, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:188, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:236 -->

## Steps

- **S1** The write check comes first.
- **S2** `checkLaneMembers` validates the lane members. The unit's scope must equal the job's scope; a namespace-scope unit is refused too.
- **S3** A group of scope `deployment` is refused.
- **S4** The lane is the row of the queue, capability set and priority; `laneCap` and `laneWeight` of the job are written to it as for an enqueue. A buried job adds nothing to the lane's counts.
- **S5** The page "Resolve the group of a job" runs when the job names a group.
- **S6** The key lock, the key policy and the follower check are skipped. A live job of the same key stays, and the buried job never waits behind it. The state is `dead`.
- **S7** The insert stores the same 23 columns as an enqueue.
- **S8** The history row has the outcome `dead`, no attempt, no start, the unit's time as its end and the error. No queued cap is counted, and the job itself marks no queue takeable.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:49-51, packages/data/src/sql/sql-job-enqueue.ts:52-60, packages/data/src/sql/sql-job-enqueue.ts:63-73, packages/data/src/sql/sql-job-enqueue.ts:77, packages/data/src/sql/sql-job-enqueue.ts:122-128, packages/data/src/sql/sql-job-enqueue.ts:130, packages/data/src/sql/sql-job-enqueue.ts:137-185, packages/data/src/sql/postgres/insert-dead-history-statement.ts:17-30, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:161-199 -->

## Settings and limits

- `laneCap` and `laneWeight`: members of the job, the lane's cap and weight; a buried job with a new cap or weight changes the lane.
- `queuedCap`: member of the job; a buried job does not count it.

<!-- src: packages/data/src/sql/sql-job-enqueue.ts:63-73, packages/data/src/sql/sql-job-enqueue.ts:185-188, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:175-186 -->

## Where to go next

- [Replay a dead job](replay-a-dead-job.md): an operator puts the dead job back to work.
- [Discard a dead job](discard-a-dead-job.md): an operator removes the dead job.
- [Enqueue a job](enqueue-a-job.md): the flow of a job that runs.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
