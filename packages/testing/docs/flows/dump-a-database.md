# Dump a database

<!-- page: template=flow-page/1 head=a1eff492 -->

A test dumps the tables, indexes and statistics of a database as text, so that it can search the dump for values that must not be stored in plain.

<!-- src: packages/testing/src/dump/dump-database.ts:15-39 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls dumpDatabase"])
  S1{"Does every query succeed?"}
  S2["Write the tables, indexes and statistics as text"]
  E1(["E1: ok"])
  E2(["E2: passed through"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| E2
  S2 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2 err
```

## Endings

| End | Result           | When                 | The caller receives                                          | Proved by                                       |
| --- | ---------------- | -------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| E1  | `ok`             | Every query answers. | The dump as one text, its sections joined by line breaks.    | `packages/testing/src/dump/dump-database.ts:39` |
| E2  | `passed through` | A query rejects.     | The error of the query, unchanged; the dump is not returned. | `packages/testing/src/dump/dump-database.ts:16` |

<!-- src: packages/testing/src/dump/dump-database.ts:15-39, packages/testing/test/dump-personal.postgres.test.ts:21, packages/testing/test/dump-personal.postgres.test.ts:46 -->

## Steps

- **S1** The queries run in this order: the analysis of the statistics, the list of tables of every schema except `pg_catalog`, `information_schema` and `pg_toast`, the rows of each table, the index definitions, and the statistics. A rejected query stops the dump.
- **S2** Each table is written under a `-- table "<schema>"."<table>"` line, then one text line per row, then the indexes under `-- indexes`, then the statistics under `-- statistics`. A double quote in a name is doubled. The query runs with the owner's connection.

<!-- src: packages/testing/src/dump/dump-database.ts:3, packages/testing/src/dump/dump-database.ts:15-39 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/dump/dump-database.ts:15-39 -->

## Where to go next

- [Find plaintext in a dump](find-plaintext-in-a-dump.md): search the dump for markers.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
