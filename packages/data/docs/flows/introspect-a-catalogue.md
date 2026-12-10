# Introspect a catalogue

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads the live tables of a namespace, or of a schema at a URL, as columns, indexes, keys, policies and security flags.

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:154-163, packages/data/src/sql/postgres/introspect-catalogue.ts:97-181 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Provision a namespace](provision-a-namespace.md), [Apply a migration file](apply-a-migration-file.md), [Compare a catalogue](compare-a-catalogue.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller introspects a database"])
  S1{"Target names a namespace?"}
  S2{"Namespace root is usable?"}
  S3["Use the schema and tables given"]
  S4{"Database answers the table query?"}
  S5{"Any table found?"}
  S6["Read columns, indexes, keys, policies"]
  S7["Assemble the tables"]
  E1(["E1: refused at set-up"])
  E2(["E2: passed through"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| S4
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E4 ok
  class E1,E2 err
```

## Endings

| End | Result              | When                                                                 | The caller receives                                                                                                                                            | Proved by                                                                                                                                   |
| --- | ------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The target names a namespace whose root is not a usable schema name. | A `TypeError`: "namespace root" and the root "is not a usable schema name". A root is a lower-case name of up to 63 characters that does not start with `pg_`. | `packages/data/src/sql/postgres/assert-namespace-root.ts:9-10`                                                                              |
| E2  | `passed through`    | A catalogue query fails.                                             | The database error; the read is one transaction.                                                                                                               | `packages/data/src/sql/postgres/introspect-catalogue.ts:102-111`                                                                            |
| E3  | `ok`                | No table of that name or schema exists.                              | A catalogue with no tables and empty `types`, `policies`, `security` and `predicates`.                                                                         | `packages/data/src/sql/postgres/introspect-catalogue.ts:106-107`                                                                            |
| E4  | `ok`                | Tables are found.                                                    | The catalogue: `tables` as specs, `types` by `table.column`, `policies` by table, `security` by table and `predicates` by index name.                          | [apply-and-introspect.test.ts](../../test/migrations/apply-and-introspect.test.ts): "introspected back, the catalogue equals the snapshots" |

<!-- src: packages/data/src/sql/postgres/postgres-schema-operations.ts:154-163, packages/data/src/sql/postgres/introspect-catalogue.ts:97-180, packages/data/src/sql/postgres/assert-namespace-root.ts:9-10, packages/data/test/migrations/apply-and-introspect.test.ts:57 -->

## Steps

- **S1** A target is either a namespace or a database `url` with an optional `schema` and `tables`.
- **S2** `assertNamespaceRoot` validates the root of a namespace target.
- **S3** The schema is `public` unless one is given; `tables` narrows the read. A `url` target opens its own transaction on that database.
- **S4** The tables are the ordinary and partitioned tables of the schema. The other queries pass their errors through as well.
- **S5** With no table the read stops.
- **S6** The columns, indexes, keys and policies of all found tables come from four queries.
- **S7** A column has a kind from its type, its nullability and its default. A primary key and a partial-index predicate are kept. A table is `tenant`-scoped with a `tenant_id` column or as an invocation table, `backend`-scoped with `backend_id`, otherwise `deployment`-scoped.

<!-- src: packages/data/src/sql/postgres/introspect-catalogue.ts:61-90, packages/data/src/sql/postgres/introspect-catalogue.ts:102-180, packages/data/src/sql/postgres/postgres-schema-operations.ts:154-163 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/postgres/introspect-catalogue.ts:61-90, packages/data/src/sql/postgres/introspect-catalogue.ts:102-180, packages/data/src/sql/postgres/postgres-schema-operations.ts:154-163 -->

## Where to go next

- [Provision a namespace](provision-a-namespace.md): provision reads the live tables before each snapshot.
- [Apply a migration file](apply-a-migration-file.md): read back what an applied file created.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
