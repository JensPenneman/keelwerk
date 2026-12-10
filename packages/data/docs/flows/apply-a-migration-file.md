# Apply a migration file

<!-- page: template=flow-page/1 head=a1eff492 -->

A planner applies one migration file to a namespace in one transaction under the namespace lock, and records it in the history.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:56-95 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Apply pending migrations](apply-pending-migrations.md), [Introspect a catalogue](introspect-a-catalogue.md), [Provision a namespace](provision-a-namespace.md).

## Diagram

```mermaid
flowchart TD
  START(["A planner applies a migration file"])
  S1{"File has no data step?"}
  S2{"Namespace root is usable?"}
  S3{"Every step renders for PostgreSQL?"}
  S4["Take the namespace lock"]
  S5{"History holds this file?"}
  S6{"Checksum is the same?"}
  S7["Run the statements"]
  S8{"Every statement succeeds?"}
  S9["Record the file in the history"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: refused at set-up"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: done"])
  E5(["E5: core.conflict 409"])
  E6(["E6: passed through"])
  E7(["E7: done"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| E1
  S2 -->|"yes"| S3
  S2 -->|"no"| E2
  S3 -->|"yes"| S4
  S3 -->|"no"| E3
  S4 --> S5
  S5 -->|"no"| S7
  S5 -->|"yes"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  S7 --> S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E7 ok
  class E1,E2,E3,E5,E6 err
```

## Endings

| End | Result              | When                                                                                                          | The caller receives                                                                                                                                            | Proved by                                                                                                                                                                |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.unsupported`  | The file carries a `data` step.                                                                               | 422, a `KeelwerkError` of kind `unsupported`: the message names the migration and its track and says that a data step waits for the kernel's runner.           | [planner-safety.test.ts](../../test/migrations/planner-safety.test.ts): "a file with a data step is refused and not recorded"                                            |
| E2  | `refused at set-up` | The namespace root is not a usable schema name.                                                               | A `TypeError`: "namespace root" and the root "is not a usable schema name". A root is a lower-case name of up to 63 characters that does not start with `pg_`. | `packages/data/src/sql/postgres/assert-namespace-root.ts:9-10`                                                                                                           |
| E3  | `core.unsupported`  | A step cannot be rendered for PostgreSQL: a merge-state step, or an `sql` step with no PostgreSQL statements. | 422, a `KeelwerkError` of kind `unsupported`; nothing is run.                                                                                                  | [personal-and-formats.test.ts](../../test/migrations/personal-and-formats.test.ts): "rendering shows the statements without running them, and the ore type fails closed" |
| E4  | `done`              | The history already holds the file with the same checksum.                                                    | Nothing; the file is skipped and nothing is written.                                                                                                           | `packages/data/src/sql/postgres/postgres-schema-operations.ts:74-75`                                                                                                     |
| E5  | `core.conflict`     | The history holds the file with another checksum.                                                             | 409, a `KeelwerkError` of kind `conflict`: the migration and its track "changed after it was applied".                                                         | `packages/data/src/sql/postgres/postgres-schema-operations.ts:76-78`                                                                                                     |
| E6  | `passed through`    | A statement fails.                                                                                            | The database error; the transaction rolls back and the history is not changed.                                                                                 | `packages/data/src/sql/postgres/postgres-schema-operations.ts:81`                                                                                                        |
| E7  | `done`              | The statements ran and the history row is written.                                                            | Nothing; the history row holds the track, id, checksum, `applied_at` from the adapter's clock, the duration and the step count.                                | [apply-and-introspect.test.ts](../../test/migrations/apply-and-introspect.test.ts): "applies every track in order and records it"                                        |

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:57-95, packages/data/src/sql/postgres/assert-namespace-root.ts:9-10, packages/data/src/sql/postgres/render-step.ts:115-122, packages/data/test/migrations/personal-and-formats.test.ts:90, packages/data/test/migrations/apply-and-introspect.test.ts:35 -->

## Steps

- **S1** The check comes before anything is rendered or run.
- **S2** `assertNamespaceRoot` validates the root; the lock and the history table use it quoted.
- **S3** Every step is rendered to SQL before the transaction opens. Statements that start with `--`, such as the note of a `rebuild` step, are not run.
- **S4** The lock is `pg_advisory_xact_lock` on a key from the purpose `apply` and the root; it ends with the transaction.
- **S5** One select looks for the track and id in `kw_migrations` of the root.
- **S6** The checksum is the SHA-256 of the file's canonical steps.
- **S7** The statements run one after the other in the same transaction.
- **S8** A failed statement ends the transaction with its error.
- **S9** The row records `steps_applied` and the elapsed milliseconds.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:20-29, packages/data/src/sql/postgres/postgres-schema-operations.ts:62-93, packages/data/src/sql/postgres/namespace-lock.ts:12-17, packages/data/src/migrations/migration-checksum.ts:10-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:20-29, packages/data/src/sql/postgres/postgres-schema-operations.ts:62-93, packages/data/src/sql/postgres/namespace-lock.ts:12-17, packages/data/src/migrations/migration-checksum.ts:10-12 -->

## Where to go next

- [Provision a namespace](provision-a-namespace.md): a new namespace gets its snapshots without replaying history.
- [Introspect a catalogue](introspect-a-catalogue.md): read back what the file created.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
