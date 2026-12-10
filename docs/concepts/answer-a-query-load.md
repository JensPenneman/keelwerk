# Answer a query load

<!-- page: template=flow-page/1 head=a1eff492 -->

A visible load of the operation `query` plans a paged, sorted read, runs it or a text search, and answers a page with its `queryState`.

<!-- src: packages/core/src/interpreter/answer-load.ts:186-238, packages/core/src/interpreter/plan-query-description.ts:20-81 -->

Reached from: [Check load visibility and authority](check-load-visibility-and-authority.md), [Answer a load by its operation](answer-a-load-by-its-operation.md).

This part follows [Check load visibility and authority](check-load-visibility-and-authority.md). The other operations are on [Answer a load by its operation](answer-a-load-by-its-operation.md).

## Diagram

```mermaid
flowchart TD
  START(["A visible query load is answered"])
  S1{"Sort fields are sortable?"}
  S2{"Scan limit is a positive integer?"}
  S3{"Page size is a positive integer?"}
  S4{"Search asked?"}
  S5{"Adapter has a search?"}
  S6["Search the index"]
  S7["Read the page"]
  S8{"Bounded scan has more pages?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.scan_limit 422"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S7
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> S8
  S7 --> S8
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E5,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | A sort field is not sortable for the entity, or for the invoked action's own entity. | 422 with an issue on the field: the field "is not a sortable field of" the entity. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "query pages against the entity paging and many caps its limit" |
| E2 | `core.validation` | `scan.limit` is not an integer of at least 1. | 422 with an issue on `scan.limit`: "A scan limit must be a positive integer." | none |
| E3 | `core.validation` | The page size, `first`, `last` or a position `limit`, is not a positive integer. | 422 with an issue on `page.first` or `page.limit`: "The page size must be a positive integer." | none |
| E4 | `core.request_not_allowed` | A search is asked and the adapter has no search. | 500: the load "is not allowed here: the adapter has no search". | none |
| E5 | `core.scan_limit` | The scan bound cut the page, more rows follow and the scan is not `partial`. | 422: the scan of the entity "reached its limit of" the given rows. | none |
| E6 | `continues` | The page is read. | No answer is sent here; the answer holds `items`, `pageInfo` and `queryState`. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "query pages against the entity paging and many caps its limit" |

<!-- src: packages/core/src/interpreter/plan-query-description.ts:10-23, packages/core/src/interpreter/plan-query-description.ts:43-52, packages/core/src/interpreter/plan-query-description.ts:56-73, packages/core/src/interpreter/answer-load.ts:186-238, packages/testing/test/kernel/run-read.test.ts:204 -->

## Steps

- **S1** The `where` is joined with the view's selection. The sort is the given one or the entity's default; every field must be in the entity's sortable fields.
- **S2** A scan bounds the rows examined; its `limit` must be at least 1.
- **S3** A page size is the given `first` or `last`, else the entity's default. A size over the entity's maximum is cut to it, never refused.
- **S4** The description may carry a text search with an index, a text and an optional subject.
- **S5** A search needs the adapter's search; its page is positioned at the head of the unit.
- **S6** The search is filtered by the planned condition and page.
- **S7** The planned query runs through the repository and its position is recorded.
- **S8** A scan that shortened the page, found a next page and is not `partial` is refused. Without a scan, a next page is only reported in `pageInfo`.

<!-- src: packages/core/src/interpreter/plan-query-description.ts:32-81, packages/core/src/interpreter/answer-load.ts:186-238, packages/core/src/protocol/query-description.ts:10-13 -->

## Settings and limits

- The entity page defaults and maximum bound the page size; a larger size is cut to the maximum.
- The default `queryState` is the decimal position; the invoker supplies the sealed token of the scope in place of it.

<!-- src: packages/core/src/interpreter/plan-query-description.ts:20-23, packages/core/src/interpreter/create-request-answerer.ts:44-54 -->

## Where to go next

- [Answer a load by its operation](answer-a-load-by-its-operation.md): `byId`, `one`, `many`, `count` and `exists`.
- [Check load visibility and authority](check-load-visibility-and-authority.md): what a load passes first.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
