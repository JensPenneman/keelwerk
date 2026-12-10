# Answer a load by its operation

<!-- page: template=flow-page/1 head=a1eff492 -->

A visible load of the operation `byId`, `one`, `many`, `count` or `exists` reads rows through the repository and answers a row, a list, a number or a flag.

<!-- src: packages/core/src/interpreter/answer-load.ts:95-182 -->

Reached from: [Check load visibility and authority](check-load-visibility-and-authority.md).

This part follows [Check load visibility and authority](check-load-visibility-and-authority.md). The operation `query` is on [Answer a query load](answer-a-query-load.md).

## Diagram

```mermaid
flowchart TD
  START(["A visible load is answered"])
  S1{"Operation is byId?"}
  S2{"Id is a string?"}
  S3{"Where is valid for the operation?"}
  S4{"Operation is many?"}
  S5{"Limit is an integer from 1 to 1000?"}
  S6["Read the rows and record the position"]
  S7{"Count came back without a total?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| S6
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"yes"| E4
  S7 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The operation is `byId` and the argument is not a string. | 422 with an issue on `id`: "An id must be a string." | none |
| E2 | `core.validation` | The operation is `one` and has no `where`, or any `where` given is not an object. | 422 with an issue on `where`: "one needs a where." or "A where must be an object." | none |
| E3 | `core.validation` | The operation is `many` and `limit` is not an integer from 1 to 1000. | 422 with an issue on `limit`: "The limit must be an integer from 1 to 1000." | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "query pages against the entity paging and many caps its limit" |
| E4 | `core.internal` | The operation is `count` and the adapter returns no total. | 500: the adapter "returned no total for a counting read" of the entity. | none |
| E5 | `continues` | The read succeeds. | No answer is sent here; the answer is a row or `undefined`, a list of rows, a number or a flag. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "positions are recorded in yield order" |

<!-- src: packages/core/src/interpreter/answer-load.ts:33-48, packages/core/src/interpreter/answer-load.ts:133-185, packages/testing/test/kernel/run-read.test.ts:165, packages/testing/test/kernel/run-read.test.ts:204 -->

## Steps

- **S1** The operation selects the read; `query` is answered on its own page.
- **S2** `byId` finds the row whose `id` equals the argument, first row only.
- **S3** `one`, `many`, `count` and `exists` take an optional `where` as a condition; `one` requires it.
- **S4** `many` takes an optional `sort` and `limit`; the limit defaults to 1000.
- **S5** The limit is checked before any read.
- **S6** The view's selection joins the condition. The repository finds the rows; the position of the snapshot is recorded; each row is masked by the view, then decoded for the authority.
- **S7** `count` asks the adapter for a total and answers it. `exists` answers whether a first row came back. `byId` and `one` answer the first row or `undefined`.

<!-- src: packages/core/src/interpreter/answer-load.ts:105-131, packages/core/src/interpreter/answer-load.ts:133-185, packages/core/src/interpreter/record-load-position.ts:5-11 -->

Within one `ctx.all`, two or more `byId` loads of the same entity, view and authority are answered by one `many` load with an `in` condition on `id`, taking one recorded read. A group over 1000 distinct ids is cut into chunks of 1000. A member the load refuses is answered alone, with its own refusal.

<!-- src: packages/core/src/interpreter/batch-all-members.ts:47-58, packages/core/src/interpreter/batch-all-members.ts:94-107, packages/core/src/interpreter/batch-all-members.test.ts:118, packages/core/src/interpreter/batch-all-members.test.ts:252, packages/core/src/interpreter/batch-all-members.test.ts:278 -->

## Settings and limits

- At most `1000` rows for `many`; its default `limit` and its greatest.

<!-- src: packages/core/src/interpreter/answer-load.ts:28-29, packages/core/src/interpreter/answer-load.ts:150-158 -->

## Where to go next

- [Answer a query load](answer-a-query-load.md): the paged, sorted `query` operation.
- [Check load visibility and authority](check-load-visibility-and-authority.md): what a load passes first.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
