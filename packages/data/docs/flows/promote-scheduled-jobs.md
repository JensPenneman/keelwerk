# Promote scheduled jobs

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller turns due `scheduled` jobs of a queue into `available` jobs, up to a limit, and learns how many it promoted.

<!-- src: packages/data/src/sql/sql-job-store.ts:234-237, packages/data/src/sql/sql-job-promote.ts:15-34 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller promotes due jobs"])
  S1{"Unit is writable?"}
  S2["Promote due jobs under lane locks"]
  S3{"Any job promoted?"}
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result          | When                                                               | The caller receives                                                         | Proved by                                                                                                                                |
| --- | --------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The unit is read-only.                                             | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write". | `packages/data/src/sql/sql-job-store.ts:235`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                        |
| E2  | `ok`            | No due job was promoted, or its lane row was held by another unit. | The count `0`.                                                              | `packages/data/src/sql/sql-job-promote.ts:31`                                                                                            |
| E3  | `ok`            | At least one job is promoted.                                      | The count of promoted jobs; the queue is marked takeable.                   | [pglite-job-take.test.ts](../../test/pglite-job-take.test.ts): "promotion counts jobs on their lane and honours the limit and the queue" |

<!-- src: packages/data/src/sql/sql-job-store.ts:235, packages/data/src/sql/sql-job-promote.ts:31-33, packages/data/test/pglite-job-take.test.ts:96 -->

## Steps

- **S1** The write check comes first.
- **S2** One statement promotes the due jobs of the queue and counts each on its lane. It locks the lane's counter row without waiting; a job of a held lane stays `scheduled`.
- **S3** The queue is marked takeable only when a job was promoted.

<!-- src: packages/data/src/sql/sql-job-promote.ts:8-33 -->

## Settings and limits

- `limit`: argument of the call; at most that many jobs per promotion.

<!-- src: packages/data/src/sql/sql-job-promote.ts:15-30 -->

## Where to go next

- [Take jobs](take-jobs.md): a worker takes the promoted jobs.
- [Enqueue a job](enqueue-a-job.md): a run time that has not come stores a job `scheduled`.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
