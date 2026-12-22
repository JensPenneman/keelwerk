# Inspect jobs

<!-- page: template=flow-page/1 head=134a4944 -->

A caller reads the lanes of a unit's reach, busiest first, or the kept and finished records of its jobs, never a job's input.

<!-- src: packages/data/src/sql/sql-job-lanes.ts:13-22, packages/data/src/sql/sql-job-inspect.ts:70-79, packages/data/src/sql/sql-job-store.ts:107-108 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller inspects jobs or lanes"])
  S1{"Limit and id are valid?"}
  S2{"Is it a lane read?"}
  S3["Read the lanes with their load"]
  S4["Read the kept rows"]
  S5{"Kept row found, or no id, or states given?"}
  S6["Read the history row of the id"]
  S7{"History row found?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> E2
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"yes"| E4
  S7 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4,E5 ok
  class E1 err
```

## Endings

| End | Result                   | When                                                                   | The caller receives                                                                                                                                                                                                                         | Proved by                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ------------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | `limit` is no whole number from 1 to 10000, or `id` is no job id.      | 400: "the limit of a job inspection is a whole number from 1 to 10000", or "a job id is a whole number from 1 to 9223372036854775807".                                                                                                      | [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect and lanes refuse a limit that is %s as validation"; [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect refuses an id that is no job id: %s"                                                                                                                                                                                                                                                                                                                                                                               |
| E2  | `ok`                     | A lane read finds lanes, or none.                                      | A list of lanes, busiest first, each with the lane's fields (`id`, `scopeId`, `queue`, `capabilities`, `priority`, `cap`, `weight`) and `running`, `due`, `queued`, `dead`, `oldestDueAt`; empty when the reach holds no lane of the queue. | [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "lanes answer the busiest first with running, due, queued and dead"; [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "a tenant unit inspects only its own scope; a namespace unit every scope"                                                                                                                                                                                                                                                                                                                                           |
| E3  | `ok`                     | The read finds kept rows, or asks for no `id`, or filters by `states`. | A list of records in id order, each with its `kept` row and `finished` history row, never the input; empty when no row matches.                                                                                                             | [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect answers kept jobs of a queue in id order without their input"; [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect filters by states and stops at the limit"; [job-inspect-scope-cases.ts](../../../testing/src/conformance/adapter/job-inspect-scope-cases.ts): "an empty states list answers nothing, also with an id"; [job-inspect-scope-cases.ts](../../../testing/src/conformance/adapter/job-inspect-scope-cases.ts): "a finished job by id: only its own tenant reads it, and no queue or state filter answers it" |
| E4  | `ok`                     | An `id` read finds no kept row but a history row.                      | One record with `kept` set to `null` and the history row as `finished`.                                                                                                                                                                     | [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect by id of a finished job answers its history row only; an unknown id answers nothing"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| E5  | `ok`                     | An `id` read finds neither a kept row nor a history row.               | An empty list.                                                                                                                                                                                                                              | [job-inspect-cases.ts](../../../testing/src/conformance/adapter/job-inspect-cases.ts): "inspect answers [] for the largest job id"; [job-inspect-scope-cases.ts](../../../testing/src/conformance/adapter/job-inspect-scope-cases.ts): "a kept job asked by id with another queue answers nothing"                                                                                                                                                                                                                                                                                                                                                                     |

<!-- src: packages/data/src/sql/check-inspect-query.ts:5-11, packages/data/src/sql/sql-job-lanes.ts:22-58, packages/data/src/sql/sql-job-inspect.ts:79-134, packages/testing/src/conformance/adapter/job-inspect-cases.ts:68, packages/testing/src/conformance/adapter/job-inspect-cases.ts:94, packages/testing/src/conformance/adapter/job-inspect-cases.ts:157, packages/testing/src/conformance/adapter/job-inspect-cases.ts:177, packages/testing/src/conformance/adapter/job-inspect-cases.ts:201, packages/testing/src/conformance/adapter/job-inspect-cases.ts:214, packages/testing/src/conformance/adapter/job-inspect-cases.ts:223, packages/testing/src/conformance/adapter/job-inspect-cases.ts:230, packages/testing/src/conformance/adapter/job-inspect-scope-cases.ts:59, packages/testing/src/conformance/adapter/job-inspect-scope-cases.ts:65, packages/testing/src/conformance/adapter/job-inspect-scope-cases.ts:71 -->

## Steps

- **S1** `limit` is a whole number from 1 to 10000. An `id`, when given, is a decimal whole number from 1 to 9223372036854775807 with no sign and no leading zero. A lane read has no `id`.
- **S2** The call is a lane read or a job read; `lanes` and `inspect` are separate members of the job store.
- **S3** One grouped scan reads each lane with its done count and its jobs, filtered by `queue`, busiest first: most due, then most running, then most queued, then lane id. `running` is `taken` less done; `due` counts available jobs whose run time has come; `queued` counts scheduled, available and waiting jobs.
- **S4** One statement reads the kept rows with their lane, done count, group row and history row, filtered by `id`, `queue`, `states` and the unit's scope, lowest id first, at most `limit`. The input of the action and the actor of the cause are never returned.
- **S5** An answer with kept rows ends the read. So does a read without `id` or with `states`, so that a state filter never answers a finished job.
- **S6** The history row of the `id`, filtered by `queue`, is read in the same reach; the record carries no kept row.
- **S7** One history row ends the read as a finished job; none ends it with an empty list.

<!-- src: packages/data/src/sql/check-inspect-query.ts:5-11, packages/data/src/sql/sql-job-store.ts:107-108, packages/data/src/sql/sql-job-lanes.ts:25-37, packages/data/src/sql/sql-job-inspect.ts:82-97, packages/data/src/sql/sql-job-inspect.ts:116-134, packages/core/src/storage/job-store.ts:165-180 -->

## Settings and limits

- At most `10000` records or lanes a read; `limit` is required.
- A tenant unit reads its own scope; a namespace unit reads every scope.

<!-- src: packages/data/src/sql/check-inspect-query.ts:6, packages/data/src/sql/job-unit-scope-id.ts:7-9, packages/data/src/sql/sql-job-inspect.ts:81, packages/data/src/sql/sql-job-lanes.ts:34 -->

## Where to go next

- [Read queue stats](read-queue-stats.md): the load of a queue per capability set.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
