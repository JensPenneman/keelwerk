# Replay a dead job

<!-- page: template=flow-page/1 head=e09f745c -->

A unit puts a dead job back to work with no attempt run; the unit answers whether it did.

<!-- src: packages/data/src/sql/sql-job-store.ts:83, packages/data/src/sql/sql-job-replay.ts:11-61 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Bury a job](bury-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit replays a dead job"])
  S1{"Unit is writable?"}
  S2{"Id is a job id?"}
  S3{"Dead job in the unit's reach?"}
  S4{"Live job holds its FIFO key?"}
  S5["Replay it as waiting"]
  S6["Replay it as available"]
  S7{"The update changed a row?"}
  S8["Remove its history row"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4,E5 ok
  class E1 err
```

## Endings

| End | Result          | When                                                                                                             | The caller receives                                                                                          | Proved by                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | --------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The unit is read-only.                                                                                           | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". Nothing is changed.              | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "in a read-only unit replay, discard and bury throw"                                                                                                                                                                                                                                                                                                                                            |
| E2  | `ok`            | The id is not a job id: no whole number from 1 to 9223372036854775807, or written with a sign or a leading zero. | `false`; nothing is changed.                                                                                 | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay and discard answer false for an id that is no number"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay and discard answer false for an id with a leading zero"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay and discard answer false for an id past the bigint range" |
| E3  | `ok`            | No job of that id is dead in the unit's reach: it is unknown, live or of another scope.                          | `false`; nothing is changed.                                                                                 | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay answers false for an unknown id, a running job and a second time"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay and discard reach the dead jobs of the unit scope only, a namespace unit reaches every scope"                                                                                                                 |
| E4  | `ok`            | The job stopped being dead before the update: another unit replayed it first.                                    | `false`; nothing is changed.                                                                                 | [job-store-dead-letter-race.postgres.test.ts](../../../adapter-postgres/test/job-store-dead-letter-race.postgres.test.ts): "a replay while another replay of the job is open waits for it and answers false, and the lane counts the job once"                                                                                                                                                                                                                                                 |
| E5  | `ok`            | The job is replayed.                                                                                             | `true`; the job is `available`, or `waiting` behind a live job of its FIFO key, and its history row is gone. | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay makes a dead job available with attempt 0 and lost leases 0, keeps its input, causation and lineage, and removes its history"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay of a FIFO dead job waits while a live job of its key is kept, and is released after it"                                                           |

<!-- src: packages/data/src/sql/sql-job-replay.ts:23, packages/data/src/sql/sql-job-replay.ts:24, packages/data/src/sql/sql-job-replay.ts:27-32, packages/data/src/sql/sql-job-replay.ts:44-60, packages/data/src/sql/sql-unit-context.ts:114-116, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:16, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:43, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:101, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:244, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:258, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:263, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:275, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:282, packages/adapter-postgres/test/job-store-dead-letter-race.postgres.test.ts:49 -->

## Steps

- **S1** The write check comes first.
- **S2** An id that is not a job id answers `false` at once: a job id is a whole number from 1 to 9223372036854775807, written without sign or leading zero (`isJobId`).
- **S3** One read finds the job where its state is `dead`. A tenant or backend unit reaches its own scope; a namespace-scope unit reaches every scope.
- **S4** Only a job with `fifo-per-key` ordering and a key looks. The advisory lock of its lane and key is taken first, as an enqueue takes it. Another job of the key in its lane that is not `dead` makes the replay wait.
- **S5** The job becomes `waiting`. It is released when the live job of its key ends.
- **S6** The job becomes `available`, whatever run time its spec held.
- **S7** The update sets `attempt` and `lost_leases` to 0, the run time to the unit's now, and clears worker, lease and start. It writes only where the state is still `dead`.
- **S8** The job's history row is deleted, so a live job has no finished record. An `available` replay counts on its lane and marks its queue takeable; a `waiting` one does neither.

<!-- src: packages/data/src/sql/sql-job-replay.ts:23-24, packages/data/src/sql/sql-job-replay.ts:25-32, packages/data/src/sql/sql-job-replay.ts:34-42, packages/data/src/sql/sql-job-replay.ts:43-51, packages/data/src/sql/sql-job-replay.ts:52-59, packages/core/src/storage/is-job-id.ts:1-6, packages/data/src/sql/sql-job-key-lock.ts:1-20, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:57, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:70, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:81, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:91, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:113, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:129, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:228, packages/testing/src/conformance/adapter/job-wake-cases.ts:282-287, packages/testing/src/conformance/adapter/queue-scenario-dead-letter-cases.ts:48, packages/adapter-postgres/test/job-store-dead-letter-race.postgres.test.ts:89 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-replay.ts:18-61 -->

## Where to go next

- [Take jobs](take-jobs.md): a worker takes the replayed job once it is available.
- [Discard a dead job](discard-a-dead-job.md): the other way an operator ends a dead job.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
