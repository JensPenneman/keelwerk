# Renew job leases

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker extends the leases of the attempts it holds; the call answers the attempts whose lease still holds.

<!-- src: packages/data/src/sql/sql-job-store.ts:246-249, packages/data/src/sql/sql-job-heartbeat.ts:9-29 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Complete a job](complete-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker renews job leases"])
  S1{"Unit is writable?"}
  S2{"Any job id is all digits?"}
  S3["Renew the leases in one statement"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result          | When                                       | The caller receives                                                                                                                  | Proved by                                                                                                                                        |
| --- | --------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.internal` | The unit is read-only.                     | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                                          | `packages/data/src/sql/sql-job-store.ts:247`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                |
| E2  | `ok`            | No attempt has a job id written in digits. | An empty list; nothing is written.                                                                                                   | `packages/data/src/sql/sql-job-heartbeat.ts:15-16`                                                                                               |
| E3  | `ok`            | The renewal statement ran.                 | The attempts whose row came back, that is those the worker still holds; the lease ends `leaseMs` milliseconds after the unit's time. | [pglite-job-complete.test.ts](../../test/pglite-job-complete.test.ts): "a heartbeat renews only the attempts the worker holds, in one statement" |

<!-- src: packages/data/src/sql/sql-job-store.ts:247, packages/data/src/sql/sql-job-heartbeat.ts:15-16, packages/data/src/sql/sql-job-heartbeat.ts:17-28, packages/data/test/pglite-job-complete.test.ts:154 -->

## Steps

- **S1** The write check comes first.
- **S2** Attempts with a job id that is not all digits are dropped.
- **S3** One statement renews every attempt of the worker that is still running; an attempt that lost its lease is not in the answer.

<!-- src: packages/data/src/sql/sql-job-heartbeat.ts:15-28 -->

## Settings and limits

- `leaseMs`: argument of the call, the lease length in milliseconds counted from the unit's clock.

<!-- src: packages/data/src/sql/sql-job-heartbeat.ts:13, packages/data/src/sql/sql-job-heartbeat.ts:23 -->

## Where to go next

- [Complete a job](complete-a-job.md): the worker ends the attempt.
- [Take jobs](take-jobs.md): a take sets the first lease.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
