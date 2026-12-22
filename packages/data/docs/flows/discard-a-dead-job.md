# Discard a dead job

<!-- page: template=flow-page/1 head=e09f745c -->

A unit removes a dead job and keeps its history row; the unit answers whether it did.

<!-- src: packages/data/src/sql/sql-job-store.ts:84, packages/data/src/sql/sql-job-discard.ts:7-30, packages/data/src/sql/postgres/discard-job-statement.ts:16-35 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Bury a job](bury-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit discards a dead job"])
  S1{"Unit is writable?"}
  S2{"Job id is all digits?"}
  S3["Delete the dead job"]
  S4["Keep or write its history row"]
  S5{"A dead job was deleted?"}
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
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4 ok
  class E1 err
```

## Endings

| End | Result          | When                                                                                                       | The caller receives                                                                             | Proved by                                                                                                                                                                                                                                                                                                                                                                       |
| --- | --------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The unit is read-only.                                                                                     | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". Nothing is changed. | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "in a read-only unit replay, discard and bury throw"                                                                                                                                                                                                                             |
| E2  | `ok`            | The job id is not written in digits.                                                                       | `false`; nothing is changed.                                                                    | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "replay and discard answer false for an id that is no number"                                                                                                                                                                                                                    |
| E3  | `ok`            | No job of that id is dead in the unit's reach: it is unknown, live, already discarded or of another scope. | `false`; nothing is changed.                                                                    | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "discard answers false for a live job"; [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "discard removes a dead job, keeps its history row and answers false the second time"                                                     |
| E4  | `ok`            | The dead job is deleted.                                                                                   | `true`; the job is gone, and its `dead` history row stays with the error it died of.            | [job-dead-letter-cases.ts](../../../testing/src/conformance/adapter/job-dead-letter-cases.ts): "discard removes a dead job, keeps its history row and answers false the second time"; [queue-scenario-dead-letter-cases.ts](../../../testing/src/conformance/adapter/queue-scenario-dead-letter-cases.ts): "a dead letter discarded never runs again and the worker stays idle" |

<!-- src: packages/data/src/sql/sql-job-discard.ts:17-18, packages/data/src/sql/sql-job-discard.ts:19-29, packages/data/src/sql/sql-unit-context.ts:114-116, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:165, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:186, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:264, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:269, packages/testing/src/conformance/adapter/queue-scenario-dead-letter-cases.ts:65 -->

## Steps

- **S1** The write check comes first.
- **S2** An id that is not all digits answers `false` at once.
- **S3** One statement deletes the row where its state is `dead` and the scope matches. A namespace-scope unit reaches every scope; any other unit its own.
- **S4** The job's `dead` history row stays. When retention removed it, the statement writes one with the error the caller gives. Death already gave back the lane count and the key.
- **S5** The answer is `true` when the statement returned a row.

<!-- src: packages/data/src/sql/sql-job-discard.ts:7-10, packages/data/src/sql/sql-job-discard.ts:17-29, packages/data/src/sql/postgres/discard-job-statement.ts:24-32, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:174, packages/testing/src/conformance/adapter/job-dead-letter-cases.ts:250 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-discard.ts:12-30 -->

## Where to go next

- [Replay a dead job](replay-a-dead-job.md): the other way an operator ends a dead job.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
