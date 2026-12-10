# Read rows by id with a generated get

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads rows by id, now or as of an instant, and malformed ids or a history read of a plain entity are refused.

<!-- src: packages/core/src/generated-actions/generated-get.ts:23-87 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md), [List and read keys](../../packages/module-api-keys/docs/flows/list-and-read-keys.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes a generated get"])
  S1{"Input an object, ids a list?"}
  S2{"ids given?"}
  S3{"At most 500 ids?"}
  S4{"properties and includeArchived well formed?"}
  S5{"asOf given?"}
  S6{"Entity keeps a chain history?"}
  S7["Read rows under the read plan"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.unsupported 422"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The input is not an object, or `ids` is not a list of strings. | 422 with an issue at the argument, such as "It must be a list of strings." | none |
| E2 | `core.validation` | `ids` is absent. | 422: "get needs ids.", with the issue "Required." at `ids`. | none |
| E3 | `core.validation` | `ids` holds more than 500 ids. | 422: "At most 500 ids.", with the same issue at `ids`. | none |
| E4 | `core.validation` | `properties` is not a list of strings, or `includeArchived` is not a boolean. | 422 with an issue at the argument. | none |
| E5 | `core.unsupported` | `asOf` is given and the entity does not keep a chain history. | 422: "<ref> is not a chain entity: it has no history to read as of an instant." | none |
| E6 | `continues` | Every argument passes and the rows are read. | No answer is sent; the output holds `list` and `notFound`, and goes on to [Shape and send the answer](shape-and-send-the-answer.md). | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "get as of an instant and history" |

<!-- src: packages/core/src/generated-actions/arguments-of.ts:4-10, packages/core/src/generated-actions/read-strings.ts:6-8, packages/core/src/generated-actions/generated-get.ts:26-30, packages/core/src/generated-actions/generated-get.ts:31-35, packages/core/src/generated-actions/generated-get.ts:36-37, packages/core/src/generated-actions/read-flag.ts:6, packages/core/src/generated-actions/generated-get.ts:42-47, packages/core/src/generated-actions/generated-get.ts:77-86, packages/testing/test/kernel/generated-actions.test.ts:180 -->

## Steps

- **S1** The input is read as an object, then `ids` as a list of strings.
- **S2** A `get` without `ids` is refused.
- **S3** The number of ids may not pass the entity page maximum.
- **S4** `properties` (or `fields`) and `includeArchived` are read; each must have its form.
- **S5** `asOf` is an instant or its RFC 3339 text; without it the rows are read as they are now.
- **S6** Only an entity that keeps a chain history can be read as of an instant.
- **S7** Ids that are no row ids, or rows the caller may not see, come back in `notFound`. A read as of now answers `state`; as of an instant, none.

<!-- src: packages/core/src/generated-actions/generated-get.ts:23-87, packages/core/src/generated-actions/as-of-instant.ts:1-4 -->

## Settings and limits

- At most `500` ids in one `get`; the entity page maximum.

<!-- src: packages/core/src/registry/entity-page.ts:21, packages/core/src/generated-actions/generated-get.ts:31-35 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): the generated reads of an entity.
- [Shape and send the answer](shape-and-send-the-answer.md): the rows the caller may read become the answer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
