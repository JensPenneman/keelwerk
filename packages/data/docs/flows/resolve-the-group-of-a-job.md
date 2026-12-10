# Resolve the group of a job

<!-- page: template=flow-page/1 head=a1eff492 -->

An enqueue of a job that names a group makes sure the group's counter row exists with the job's limits.

<!-- src: packages/data/src/sql/sql-job-group.ts:19-40 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Enqueue a job](enqueue-a-job.md), [Provision a job group](provision-a-job-group.md).

## Diagram

```mermaid
flowchart TD
  START(["An enqueue names a job group"])
  S1{"Namespace group in a lower unit?"}
  S2{"Group row exists?"}
  S3{"Group rate is valid?"}
  S4["Insert the row or re-limit it"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4 ok
  class E1,E3 err
```

## Endings

| End | Result                   | When                                                                                  | The caller receives                                                                                                        | Proved by                                                                                                                                                                                                                                                                                                       |
| --- | ------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`          | A tenant, backend or deployment unit names a namespace group that nobody provisioned. | 500, a `KeelwerkError` of kind `internal`: "the namespace job group" and its key "is not provisioned". Nothing is written. | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "an enqueue from a tenant unit into a namespace group nobody provisioned fails and writes nothing"; [pglite-provision-job-groups.test.ts](../../test/pglite-provision-job-groups.test.ts): "without the group the enqueue fails with the internal error" |
| E2  | `ok`                     | The namespace group exists.                                                           | The group key and `changed` false; the row is only read.                                                                   | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "a group that spans the namespace has no scope; a namespace unit creates and re-limits it, tenants only read it"                                                                                                                                         |
| E3  | `core.malformed_request` | The rate is not `<count>/<number><ms                                                  | s                                                                                                                          | m                                                                                                                                                                                                                                                                                                               | h   | d>`, or the count or period is not positive. | 400, a `KeelwerkError` of kind `validation`: "the group rate" and the rate "is not" the form, or "must be positive". | `packages/data/src/sql/parse-group-rate.ts:16-24` |
| E4  | `ok`                     | The row is inserted, or an existing row takes other limits, or it is left as it is.   | The group key and `changed`: true when an existing row took other limits.                                                  | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "a group that spans the namespace has no scope; a namespace unit creates and re-limits it, tenants only read it"                                                                                                                                         |

<!-- src: packages/data/src/sql/sql-job-group.ts:25-39, packages/data/src/sql/parse-group-rate.ts:16-24, packages/data/src/sql/upsert-job-group.ts:28-50, packages/data/test/job-enqueue.test.ts:154, packages/data/test/job-enqueue.test.ts:186, packages/data/test/pglite-provision-job-groups.test.ts:26 -->

## Steps

- **S1** A group of scope `namespace` is only read in a unit of lower scope; writing its row would make tenants wait on each other.
- **S2** The check selects the row with no scope id.
- **S3** `parseGroupRate` reads the rate; units are `ms`, `s`, `m`, `h` and `d`.
- **S4** A new row starts with a full token bucket and the group's concurrency. An existing row keeps its counters and takes the limits only when they differ. A group of another scope is keyed by the unit's scope id; a namespace group has none.

<!-- src: packages/data/src/sql/sql-job-group.ts:25-39, packages/data/src/sql/upsert-job-group.ts:28-50, packages/data/src/sql/parse-group-rate.ts:3-25 -->

## Settings and limits

- `rate`: member of a group, `<count>/<number><unit>` with unit `ms`, `s`, `m`, `h` or `d`; count and period at least 1.
- `concurrency`: member of a group; a group without one has no running limit.

<!-- src: packages/data/src/sql/parse-group-rate.ts:3-25, packages/data/src/sql/upsert-job-group.ts:28-35 -->

## Where to go next

- [Enqueue a job](enqueue-a-job.md): the flow that calls this one.
- [Provision a job group](provision-a-job-group.md): a namespace unit creates the namespace group.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
