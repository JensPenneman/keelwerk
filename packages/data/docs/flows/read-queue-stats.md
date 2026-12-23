# Read queue stats

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads the load of a queue, or of every queue, per capability set, in the whole reach or in chosen scopes: due, running, queued and dead jobs, waits and run times.

<!-- src: packages/data/src/sql/sql-job-store.ts:108, packages/data/src/sql/sql-job-stats.ts:11-39 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller reads queue stats"])
  S1["Read the lane tables"]
  S2["Map rows to entries"]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result | When          | The caller receives                                                                                                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The read ran. | A list with one entry per queue and capability set: `due`, `oldestDueSeconds`, `arrivalsPerSecond`, `meanRunSeconds`, `running`, `queued`, `dead`, `nextDueAt`; empty when no lane exists or `scopeIds` is empty. | [pglite-job-take.test.ts](../../test/pglite-job-take.test.ts): "due jobs, the oldest wait, arrivals, the next time and the mean run time"; [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "stats count dead letters, and scopeIds keep only those scopes (an empty list: none)"; [job-inspect-scope-cases.ts](../../../testing/src/conformance/adapter/job-inspect-scope-cases.ts): "stats from a tenant unit: scope ids never widen its reach"; [job-inspect-scope-cases.ts](../../../testing/src/conformance/adapter/job-inspect-scope-cases.ts): "stats scope ids keep only the history rows of those scopes in the mean run time" |

<!-- src: packages/data/src/sql/sql-job-stats.ts:16-38, packages/data/src/sql/postgres/job-stats-statement.ts:27-48, packages/data/test/pglite-job-take.test.ts:250, packages/testing/src/conformance/adapter/job-inspect-cases.ts:272, packages/testing/src/conformance/adapter/job-inspect-scope-cases.ts:26, packages/testing/src/conformance/adapter/job-inspect-scope-cases.ts:37 -->

## Steps

- **S1** One statement reads the lane tables for the queue, or for every queue when none is given, at the unit's time and in its reach. With `scopeIds`, only the lanes, jobs and history rows of those scopes count; an empty list keeps none.
- **S2** `capabilities` is the capability set split at commas, `[]` when empty. `dead` counts the jobs in state `dead`. `arrivalsPerSecond` is the arrivals count divided by 60. `sloSeconds` is always `0`.

<!-- src: packages/data/src/sql/sql-job-stats.ts:16-38, packages/data/src/sql/postgres/job-stats-statement.ts:5-12, packages/data/src/sql/postgres/job-stats-statement.ts:24-48 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-stats.ts:16-38 -->

## Where to go next

- [Take jobs](take-jobs.md): a take reads the same lanes to serve them fairly.
- [Inspect jobs](inspect-jobs.md): the lanes and the records of single jobs.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
