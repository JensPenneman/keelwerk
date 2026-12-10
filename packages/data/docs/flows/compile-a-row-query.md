# Compile a row query

<!-- page: template=flow-page/1 head=a1eff492 -->

A SQL adapter turns a row query (filter, sort, page, `total`, `forUpdate`, `positioned`) into the select statements that read the page.

<!-- src: packages/data/src/sql/compile-row-query.ts:96-167 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Read a row page](read-a-row-page.md).

## Diagram

```mermaid
flowchart TD
  START(["An adapter compiles a row query"])
  S1{"Sort keys are valid?"}
  S2{"Page window is valid?"}
  S3{"Positioned query has its expression?"}
  S4{"Positioned query reads for update?"}
  S5{"Filter compiles?"}
  S6{"Page carries a cursor?"}
  S7[["Decode a cursor"]]
  S8{"Every selected field exists?"}
  S9["Build the statements"]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.personal_operator 422"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.internal 500"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: passed through"])
  E7(["E7: core.malformed_request 400"])
  E8(["E8: ok 200"])
  START --> S1
  S1 -->|"valid"| S2
  S1 -->|"malformed key"| E1
  S1 -->|"personal field"| E2
  S2 -->|"yes"| S3
  S2 -->|"no"| E3
  S3 -->|"yes"| S4
  S3 -->|"no"| E4
  S4 -->|"no"| S5
  S4 -->|"yes"| E5
  S5 -->|"yes"| S6
  S5 -->|"no"| E6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 -->|"cursor accepted"| S8
  S7 -->|"refused"| E6
  S8 -->|"yes"| S9
  S8 -->|"no"| E7
  S9 --> E8
  click S7 href "decode-a-cursor.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
  class S7 link
```

Links in the diagram: [Decode a cursor](decode-a-cursor.md).

## Endings

| End | Result                   | When                                                                                                | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                             |
| --- | ------------------------ | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | A sort field does not exist, has no order, or is named twice.                                       | 400, a `KeelwerkError` of kind `validation`: "cannot sort by" the field and the reason.                                           | [compile-sort.test.ts](../../src/sql/compile-sort.test.ts): "a field named twice is refused"                                                                                                                                                                          |
| E2  | `core.personal_operator` | A sort field is a personal field.                                                                   | 422, a `KeelwerkError` of kind `unsupported`: "cannot sort by the personal field" and the field.                                  | `packages/data/src/sql/compile-sort.ts:73-75`                                                                                                                                                                                                                         |
| E3  | `core.malformed_request` | The page mixes opposite arguments such as `first` with `last`, or `position` is beyond the maximum. | 400, a `KeelwerkError` of kind `validation` that names the rule, such as "a page takes first or last, not both".                  | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "first and last is core.malformed_request"; [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "a position beyond the maximum is core.malformed_request"                     |
| E4  | `core.internal`          | The query is `positioned` and no position expression is given.                                      | 500, a `KeelwerkError` of kind `internal`: "a positioned query needs the position expression of its scope".                       | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "positioned needs the position expression, and cannot lock"                                                                                                                                     |
| E5  | `core.malformed_request` | The query is `positioned` and `forUpdate`.                                                          | 400, a `KeelwerkError` of kind `validation`: "a locked load reads its position with the event store, not with the row statement". | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "positioned needs the position expression, and cannot lock"                                                                                                                                     |
| E6  | `passed through`         | The filter or the cursor is refused.                                                                | The error of the filter compiler, or `core.cursor_mismatch` from the cursor page.                                                 | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "a cursor issued for another sort is core.cursor_mismatch"                                                                                                                                      |
| E7  | `core.malformed_request` | A selected field does not exist on the entity.                                                      | 400, a `KeelwerkError` of kind `validation`: the entity "has no field" and the name.                                              | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "a field mask naming an unknown field"                                                                                                                                                          |
| E8  | `ok`                     | The statements are built.                                                                           | The compiled query: the page select, a count select when `total` is set, and a `read` function that turns raw rows into a page.   | [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "filter, archived default, sort, page size and scope"; [compile-row-query.test.ts](../../src/sql/compile-row-query.test.ts): "total is a second statement over the same filter, without paging" |

<!-- src: packages/data/src/sql/compile-row-query.ts:99-112, packages/data/src/sql/compile-row-query.ts:114-147, packages/data/src/sql/compile-row-query.ts:25-29, packages/data/src/sql/compile-sort.ts:60-95, packages/data/src/sql/window-of.ts:11-95, packages/data/src/sql/compile-row-query.test.ts:34, packages/data/src/sql/compile-row-query.test.ts:151, packages/data/src/sql/compile-row-query.test.ts:216, packages/data/src/sql/compile-row-query.test.ts:228, packages/data/src/sql/compile-row-query.test.ts:235, packages/data/src/sql/compile-sort.test.ts:69 -->

## Steps

- **S1** The sort keys are resolved in order; `id` is appended when missing, and keys after `id` are dropped.
- **S2** `windowOf` reads the page: `first` or `last` with `after` or `before`, or a `position` and `limit`. Sizes are whole numbers from 0; a position stays within the maximum offset.
- **S3** A `positioned` query reads the scope's position counter in the same statement.
- **S4** The two cannot be combined.
- **S5** An archivable entity hides archived rows unless `includeArchived` is set, and hides erased rows unless `includeErased` is set. The filter adds its own predicates.
- **S6** `after` or `before` carries a cursor.
- **S7** The page Decode a cursor checks the cursor against this sort and filter; the keyset condition is added to the predicates.
- **S8** The selected fields are the system fields, the `select` mask or all fields, the sort fields, and `kwErasedAt` with `includeErased`. A column that reads as text is selected cast to text.
- **S9** The select takes the predicates, the sort order, one row more than the page size and the offset. `forUpdate` locks the rows; `positioned` wraps the select in a lateral join with the position. `total` builds a count over the same filter without a cursor.

<!-- src: packages/data/src/sql/compile-row-query.ts:25-56, packages/data/src/sql/compile-row-query.ts:99-167, packages/data/src/sql/window-of.ts:11-95, packages/data/src/sql/compile-sort.ts:60-95 -->

## Settings and limits

- `maxOffset`: request member, the largest `position` of position paging; `10000` by default.
- `limit`: the page size plus one row is fetched to learn whether more rows follow.

<!-- src: packages/data/src/sql/compile-row-query.ts:100, packages/data/src/sql/window-of.ts:23-52 -->

## Where to go next

- [Decode a cursor](decode-a-cursor.md): the check of a page cursor.
- [Read a row page](read-a-row-page.md): turn the raw rows into a page.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
