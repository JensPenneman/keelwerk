# Read a page with a generated query

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads one page of an entity's rows, filtered and sorted, and malformed paging arguments are refused.

<!-- src: packages/core/src/generated-actions/generated-query.ts:21-58 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md), [List and read keys](../../packages/module-api-keys/docs/flows/list-and-read-keys.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes a generated query"])
  S1{"Input, filter and sort well formed?"}
  S2{"first and last are valid sizes?"}
  S3{"first and last both given?"}
  S4{"after, before, properties and flags well formed?"}
  S5["Read the page under the plan"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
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
| E1 | `core.validation` | The input is not an object, `filter` is not an object, or `sort` is not a list of sortable fields. | 422 with an issue at the argument and a message such as "A sort must be a list." | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "query pages by cursor, binds cursors to the sort and refuses a page over the maximum" |
| E2 | `core.validation` | `first` or `last` is not a positive integer, or is over the maximum size. | 422 with an issue at `first` or `last`: "It must be a positive integer." or "It must be at most 500." | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "query pages by cursor, binds cursors to the sort and refuses a page over the maximum" |
| E3 | `core.validation` | `first` and `last` are both given. | 422: "first and last cannot be combined.", with an issue at `last`. | none |
| E4 | `core.validation` | `after` or `before` is not a string, `properties` is not a list of strings, or `total` or `includeArchived` is not a boolean. | 422 with an issue at the argument, such as "It must be a string." | none |
| E5 | `continues` | Every argument passes and the page is read. | No answer is sent; the page goes on to [Shape and send the answer](shape-and-send-the-answer.md). | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "create, get, update, archive, restore and query" |

<!-- src: packages/core/src/generated-actions/arguments-of.ts:4-10, packages/core/src/generated-actions/read-filter.ts:9, packages/core/src/generated-actions/read-sort.ts:21-41, packages/core/src/generated-actions/read-size.ts:4-10, packages/core/src/generated-actions/generated-query.ts:26-32, packages/core/src/generated-actions/generated-query.ts:33-36, packages/core/src/generated-actions/read-string.ts:6, packages/core/src/generated-actions/read-strings.ts:6-8, packages/core/src/generated-actions/read-flag.ts:6, packages/core/src/generated-actions/invalid-argument.ts:5-7, packages/testing/test/kernel/generated-actions.test.ts:75, packages/testing/test/kernel/generated-actions.test.ts:29 -->

## Steps

- **S1** The input is read as an object, then `filter` and `sort`; a sort names only the entity's sortable fields, and defaults to `id` ascending.
- **S2** `first` and `last` are read before anything else of paging: an integer from `1` up to the page maximum, or absent.
- **S3** `first` takes `after`, `last` takes `before`; naming both is refused.
- **S4** `after`, `before`, `properties`, `total` and `includeArchived` are read; each must have its form.
- **S5** The rows are read with the caller's filter conjoined with the read plan. The answer holds `items`, `pageInfo`, `total` when asked, and `queryState`.

<!-- src: packages/core/src/generated-actions/generated-query.ts:21-58, packages/core/src/registry/entity-page.ts:17-22 -->

## Settings and limits

- At most `500` rows in one page; the entity page maximum.
- The page size is `50` when `first` is not given; the entity page default.

<!-- src: packages/core/src/registry/entity-page.ts:19-22, packages/core/src/generated-actions/generated-query.ts:45 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): the generated reads of an entity.
- [Shape and send the answer](shape-and-send-the-answer.md): the rows the caller may read become the answer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
