# Read a row page

<!-- page: template=flow-page/1 head=a1eff492 -->

An adapter turns the raw rows of a compiled row query into a page: decoded rows, page info, cursors, `total` and scope position.

<!-- src: packages/data/src/sql/compile-row-query.ts:194-220 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Compile a row query](compile-a-row-query.md).

## Diagram

```mermaid
flowchart TD
  START(["An adapter reads the raw rows"])
  S1["Drop padding and lookahead rows"]
  S2["Restore order and decode the rows"]
  S3["Derive page info and cursors"]
  S4{"Positioned query?"}
  S5{"Position counter row exists?"}
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E1
  S5 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result          | When                                                                  | The caller receives                                                                                                                            | Proved by                                                                                                                                                                                                                                             |
| --- | --------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | The query is `positioned` and the position of the first row is empty. | 500, a `KeelwerkError` of kind `internal`: "the scope has no position counter row".                                                            | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "a position expression that yields NULL is core.internal, not a SyntaxError"                                                                                                    |
| E2  | `ok`            | The page is built.                                                    | The page: `rows`, `pageInfo` with `hasNextPage`, `hasPreviousPage`, `startCursor` and `endCursor`, plus `total` and `position` when asked for. | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "decodes rows, omits absent values and drops the lookahead row"; [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "the total and the position are carried" |

<!-- src: packages/data/src/sql/compile-row-query.ts:169-220, packages/data/src/sql/compile-row-query.test.ts:189, packages/data/src/sql/compile-row-query.test.ts:252, packages/data/src/sql/compile-row-query.test.ts:296 -->

## Steps

- **S1** A `positioned` statement pads an empty result with one row that holds only the position; rows without an id are dropped. More rows than the page size means more pages follow, and the extra row is dropped.
- **S2** A backwards page is reversed to the sort order. A stored null is left out of the row; every other value is decoded by its codec.
- **S3** `hasNextPage` and `hasPreviousPage` follow the direction and whether a cursor or offset was given. A cursor holds the sort values, the row id and the signature of the sort and filter.
- **S4** Only a `positioned` query carries a position. `total` is added when the count row is given.
- **S5** The position is a number, a bigint or a string; anything else means the counter row is missing.

<!-- src: packages/data/src/sql/compile-row-query.ts:169-220 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/compile-row-query.ts:169-220 -->

## Where to go next

- [Compile a row query](compile-a-row-query.md): the flow that builds the statements this flow reads.
- [Decode a cursor](decode-a-cursor.md): the cursors this page issues are read back by that flow.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
