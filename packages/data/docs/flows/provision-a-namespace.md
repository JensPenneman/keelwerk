# Provision a namespace

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller brings a namespace up to date in one transaction: the framework steps, the tables of the given snapshots and the namespace job groups.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:115-153 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Apply a migration file](apply-a-migration-file.md), [Apply framework steps](apply-framework-steps.md), [Introspect a catalogue](introspect-a-catalogue.md), [Provision a job group](provision-a-job-group.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller provisions a namespace"])
  S1{"Namespace root is usable?"}
  S2["Take the namespace lock"]
  S3[["Apply framework steps"]]
  S4{"Framework steps applied?"}
  S5["Create the tables of each snapshot"]
  S6{"Every statement succeeds?"}
  S7["Upsert namespace job groups"]
  E1(["E1: refused at set-up"])
  E2(["E2: passed through"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 --> E3
  click S3 href "apply-framework-steps.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S3 link
```

Links in the diagram: [Apply framework steps](apply-framework-steps.md).

## Endings

| End | Result              | When                                                                            | The caller receives                                                                                                                                            | Proved by                                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The namespace root is not a usable schema name.                                 | A `TypeError`: "namespace root" and the root "is not a usable schema name". A root is a lower-case name of up to 63 characters that does not start with `pg_`. | `packages/data/src/sql/postgres/assert-namespace-root.ts:9-10`                                                                                                                                                                                                                                                                                                       |
| E2  | `passed through`    | A framework step is refused, or a statement of a snapshot or a job group fails. | The error; the transaction rolls back, so nothing of this call stays. A framework step refusal is a `core.conflict` (409) listed on its own page.              | [pglite-framework-steps.test.ts](../../test/pglite-framework-steps.test.ts): "a recorded step with another checksum refuses with conflict"                                                                                                                                                                                                                           |
| E3  | `done`              | The steps, snapshots and groups are in place.                                   | Nothing; every snapshot table that was missing exists, and each namespace-scope job group has its row.                                                         | [planner-safety.test.ts](../../test/migrations/planner-safety.test.ts): "provision twice with the same snapshots changes nothing and does not throw"; [pglite-provision-job-groups.test.ts](../../test/pglite-provision-job-groups.test.ts): "provisioning with a namespace group lets a tenant unit enqueue into it, re-limits it and skips groups of other scopes" |

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:115-152, packages/data/src/sql/postgres/assert-namespace-root.ts:9-10, packages/data/test/pglite-framework-steps.test.ts:159, packages/data/test/pglite-framework-steps.test.ts:178, packages/data/test/pglite-provision-job-groups.test.ts:13 -->

## Steps

- **S1** `assertNamespaceRoot` validates the root first.
- **S2** The lock is the same `apply` lock as Apply a migration file takes, so two provisions of one root take turns.
- **S3** The page Apply framework steps records and runs the missing steps. A root counts as fresh when no schema of that name exists; the root `kw__control` also gets the control tables.
- **S4** A refusal of that page leaves this flow at once.
- **S5** For each snapshot the live catalogue is read, the steps that bring it to the snapshot are derived, and their SQL runs. Existing tables are not replayed from history.
- **S6** A failed statement ends the transaction.
- **S7** Only a job group of scope `namespace` is written; groups of another scope are skipped.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:116-151, packages/data/src/sql/postgres/apply-framework-steps.ts:21-89 -->

## Settings and limits

- `role`: option of the operations, the application role that is granted the tables a namespace creates.
- `clock`: option of the operations, the source of `applied_at` and of the group's token bucket; the system clock by default.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:35-41, packages/data/src/sql/postgres/postgres-schema-operations.ts:126-128 -->

## Where to go next

- [Apply framework steps](apply-framework-steps.md): the first thing this flow does inside its transaction.
- [Introspect a catalogue](introspect-a-catalogue.md): the read of the live tables before each snapshot.
- [Apply a migration file](apply-a-migration-file.md): the way a planned file reaches a namespace.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
