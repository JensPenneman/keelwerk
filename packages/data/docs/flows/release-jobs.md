# Release jobs

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker gives its running attempts back; the jobs become `available` again and the call answers the attempts that moved.

<!-- src: packages/data/src/sql/sql-job-store.ts:242-245, packages/data/src/sql/sql-job-release-attempts.ts:20-57 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker releases job attempts"])
  S1{"Unit is writable?"}
  S2{"Any job id is all digits?"}
  S3["Give the running attempts back"]
  S4{"Any attempt moved?"}
  S5["Return slots at the commit"]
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
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4 ok
  class E1 err
```

## Endings

| End | Result          | When                                       | The caller receives                                                         | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The unit is read-only.                     | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". | `packages/data/src/sql/sql-job-store.ts:243`, `packages/data/src/sql/sql-unit-context.ts:114-116` |
| E2  | `ok`            | No attempt has a job id written in digits. | An empty list; nothing is written.                                          | `packages/data/src/sql/sql-job-release-attempts.ts:26-27`                                         |
| E3  | `ok`            | The worker holds none of the attempts.     | An empty list.                                                              | `packages/data/src/sql/sql-job-release-attempts.ts:32`                                            |
| E4  | `ok`            | At least one attempt moved.                | The attempts that moved back to `available`.                                | `packages/data/src/sql/sql-job-release-attempts.ts:55-56`                                         |

<!-- src: packages/data/src/sql/sql-job-store.ts:243, packages/data/src/sql/sql-job-release-attempts.ts:26-32, packages/data/src/sql/sql-job-release-attempts.ts:55-56 -->

## Steps

- **S1** The write check comes first.
- **S2** Attempts with a job id that is not all digits are dropped.
- **S3** One statement moves the worker's running attempts to `available`.
- **S4** A moved attempt is one whose row came back.
- **S5** The queues of the jobs are marked takeable, or every queue when a job is in a group. The lane `taken` count and the group slot are given back at the end of the unit; a release moves no `done` counter.

<!-- src: packages/data/src/sql/sql-job-release-attempts.ts:26-56 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-release-attempts.ts:26-56 -->

## Where to go next

- [Take jobs](take-jobs.md): a worker takes a released job again.
- [Complete a job](complete-a-job.md): the other way an attempt ends.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
