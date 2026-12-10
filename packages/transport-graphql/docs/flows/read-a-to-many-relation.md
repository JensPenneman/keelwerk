# Read a to-many relation

<!-- page: template=flow-page/1 head=a1eff492 -->

A relation field of an entity runs one query of the target entity per parent row, with the relation condition joined to the caller's filter.

<!-- src: packages/transport-graphql/src/resolve/relation-resolver.ts:7-25 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Resolve a node by id](resolve-a-node-by-id.md), [Build an entity type](build-an-entity-type.md).

## Diagram

```mermaid
flowchart TD
  START(["A relation field is selected"])
  S1["Join the filter and the relation condition"]
  S2[["Life of an action call"]]
  S3{"Does the query succeed?"}
  S4{"Does the output encode?"}
  E1(["E1: passed through"])
  E2(["E2: core.internal"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  click S2 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3 ok
  class E2 err
  class S2 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                 | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                                   |
| --- | ---------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The decode of the arguments or the query of the target entity fails. | The error in the GraphQL error form, on the relation field of that parent.                                 | `packages/transport-graphql/src/resolve/run-query.ts:13-16`                                                                                                                                                                                 |
| E2  | `core.internal`  | The output of the query does not fit its output node.                | A field error: `extensions.code` `INTERNAL_SERVER_ERROR` and the public message; the cause is logged once. | `packages/transport-graphql/src/resolve/encode-output.ts:30-35`                                                                                                                                                                             |
| E3  | `ok`             | The query answers a page.                                            | 200 with the connection of the rows the caller may see; a row it may not see is absent.                    | [batching.test.ts](../../test/batching.test.ts): "a to-many relation runs one query per parent with the relation condition"; [batching.test.ts](../../test/batching.test.ts): "the caller's own filter is joined to the relation condition" |

<!-- src: packages/transport-graphql/src/resolve/run-query.ts:13-16, packages/transport-graphql/src/resolve/encode-output.ts:30-35, packages/transport-graphql/src/resolve/run-query.ts:17, packages/transport-graphql/test/batching.test.ts:112, packages/transport-graphql/test/batching.test.ts:142 -->

## Steps

- **S1** The condition says that the `by` field of the target equals the id of the parent. A filter of the caller is joined to it with `and`; `total` is set when `totalCount` is selected.
- **S2** The target's generated `query` runs once for each parent, under the session of the request, so a rule hides every row the caller may not read.
- **S3** A failure is thrown as the GraphQL error of the field.
- **S4** The output is encoded once into its wire form; every field below reads that form.

<!-- src: packages/transport-graphql/src/resolve/relation-resolver.ts:17-23, packages/transport-graphql/src/resolve/connection-input.ts:6-12, packages/transport-graphql/src/resolve/run-query.ts:13-17, packages/transport-graphql/src/resolve/encode-output.ts:14-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/resolve/relation-resolver.ts:13-25 -->

## Where to go next

- [Build an entity type](build-an-entity-type.md): where the relation field is added, only when its query is served.
- [Read a referenced row](read-a-referenced-row.md): the object beside a to-one reference.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
