# Compare a catalogue

<!-- page: template=flow-page/1 head=a1eff492 -->

A check compares the live database with the track snapshots and lists every difference in tables, columns, indexes, keys and row-level security.

<!-- src: packages/data/src/migrations/compare-catalogue.ts:89-204 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Introspect a catalogue](introspect-a-catalogue.md).

## Diagram

```mermaid
flowchart TD
  START(["A check compares a catalogue"])
  S1["Merge the snapshots into expected tables"]
  S2["Compare each expected table"]
  S3["List live tables no snapshot names"]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result | When                | The caller receives                                                                                                           | Proved by                                                                                                                                                                                                                                                                                                           |
| --- | ------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The comparison ran. | A list of differences in a stable order, each with `table`, `kind` and `detail`; the list is empty when the database matches. | [apply-and-introspect.test.ts](../../test/migrations/apply-and-introspect.test.ts): "introspected back, the catalogue equals the snapshots"; [planner-safety.test.ts](../../test/migrations/planner-safety.test.ts): "db check reports a table without forced row-level security or without its maintenance policy" |

<!-- src: packages/data/src/migrations/compare-catalogue.ts:96-203, packages/data/test/migrations/apply-and-introspect.test.ts:57 -->

## Steps

- **S1** Tables of the live catalogue whose name `ignoreTable` accepts are left out; by default the framework's `kw_` tables.
- **S2** An expected table that is absent is `missingTable`. For a present table the check reports missing or extra columns, a changed type, nullability or default, a changed primary key, missing, extra or changed indexes (columns, uniqueness, method and partial predicate) and foreign keys, a missing `scoped` or `maintenance` policy, and row-level security that is not both enabled and forced.
- **S3** A live table that no snapshot names is `extraTable`.

<!-- src: packages/data/src/migrations/compare-catalogue.ts:95-203 -->

## Settings and limits

- `ignoreTable`: option, a function over a table name; the framework's `kw_` tables by default.

<!-- src: packages/data/src/migrations/compare-catalogue.ts:78-95 -->

## Where to go next

- [Introspect a catalogue](introspect-a-catalogue.md): reads the live catalogue this flow compares.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
