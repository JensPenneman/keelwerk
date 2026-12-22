# Provision a job group

<!-- page: template=flow-page/1 head=a1eff492 -->

A namespace-scope unit creates or re-limits the row of a job group that spans the namespace.

<!-- src: packages/data/src/sql/sql-job-store.ts:98-102, packages/data/src/sql/provision-job-group.ts:11-17 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Resolve the group of a job](resolve-the-group-of-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit provisions a job group"])
  S1{"Unit is writable?"}
  S2{"Namespace unit, namespace group?"}
  S3{"Group rate is valid?"}
  S4["Insert the row or re-limit it"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result                   | When                                                                              | The caller receives                                                                                               | Proved by                                                                                                                                                                                                      |
| --- | ------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`          | The unit is read-only.                                                            | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                       | `packages/data/src/sql/provision-job-group.ts:12`, `packages/data/src/sql/sql-unit-context.ts:114-116`                                                                                                         |
| E2  | `core.internal`          | The unit is not a namespace-scope unit, or the group is not of scope `namespace`. | 500, a `KeelwerkError` of kind `internal`: "a namespace job group is provisioned by a namespace-scope unit only". | [job-enqueue.test.ts](../../test/job-enqueue.test.ts): "only a namespace unit provisions a group, and only a namespace group"                                                                                  |
| E3  | `core.malformed_request` | The rate is not `<count>/<number><ms                                              | s                                                                                                                 | m                                                                                                                                                                                                              | h   | d>`, or the count or period is not positive. | 400, a `KeelwerkError` of kind `validation`, as in Resolve the group of a job. | `packages/data/src/sql/parse-group-rate.ts:16-24` |
| E4  | `ok`                     | The row is inserted or re-limited.                                                | Nothing; every queue is marked takeable at the commit, since new limits can free waiting jobs.                    | [pglite-provision-job-groups.test.ts](../../test/pglite-provision-job-groups.test.ts): "provisioning with a namespace group lets a tenant unit enqueue into it, re-limits it and skips groups of other scopes" |

<!-- src: packages/data/src/sql/provision-job-group.ts:12-16, packages/data/src/sql/parse-group-rate.ts:16-24, packages/data/src/sql/sql-job-store.ts:98-102, packages/data/test/job-enqueue.test.ts:174, packages/data/test/pglite-provision-job-groups.test.ts:13 -->

## Steps

- **S1** `writable` refuses a read-only unit.
- **S2** Both parts must hold: the unit has `namespace` scope and the group has `namespace` scope.
- **S3** The rate check is the one of Resolve the group of a job.
- **S4** The row has no scope id. A new row starts with a full token bucket; an existing row takes other limits only when they differ.

<!-- src: packages/data/src/sql/provision-job-group.ts:12-16, packages/data/src/sql/upsert-job-group.ts:28-50, packages/data/src/sql/sql-job-store.ts:98-102 -->

## Settings and limits

- `rate` and `concurrency` are members of the group; see Resolve the group of a job.

<!-- src: packages/data/src/sql/parse-group-rate.ts:3-25 -->

## Where to go next

- [Resolve the group of a job](resolve-the-group-of-a-job.md): a tenant unit reads the row this flow writes.
- [Provision a namespace](provision-a-namespace.md): the schema operation that also provisions namespace groups.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
