# Resolve a node by id

<!-- page: template=flow-page/1 head=a1eff492 -->

The query fields `node` and `nodes` read entity rows by their public id; an id the caller may not read answers `null`.

<!-- src: packages/transport-graphql/src/resolve/node-by-id.ts:9-24, packages/transport-graphql/src/resolve/nodes-resolver.ts:8-26, packages/transport-graphql/src/resolve/node-resolver.ts:5-10 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Run a GraphQL operation](run-a-graphql-operation.md).

## Diagram

```mermaid
flowchart TD
  START(["A query asks for node or nodes"])
  S1{"Does nodes hold over 100 ids?"}
  S2{"Does the id have a prefix?"}
  S3{"Does an entity use that prefix?"}
  S4{"Does the entity have a served get?"}
  S5[["Life of an action call"]]
  S6{"Does the get succeed?"}
  S7{"Does the get return the row?"}
  E1(["E1: core.validation 422"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  E5(["E5: passed through"])
  E6(["E6: ok 200"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| E7
  click S5 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E2,E3,E4,E6,E7 ok
  class E1 err
  class S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                       | The caller receives                                                                               | Proved by                                                                                                                            |
| --- | ----------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.validation` | `nodes` gets more than 100 ids and the gate did not refuse them first.     | 422 with an issue at `nodes.ids`: "The field nodes takes at most 100 ids; the request sends <n>." | [limits-pages.test.ts](../../test/limits-pages.test.ts): "the nodes resolver refuses a list above the bound itself, before any load" |
| E2  | `ok`              | The id has no `_` after a prefix.                                          | 200 with `null` for that id.                                                                      | `packages/transport-graphql/src/resolve/node-by-id.ts:16-17`                                                                         |
| E3  | `ok`              | No entity of the surface uses the id's prefix.                             | 200 with `null` for that id.                                                                      | `packages/transport-graphql/src/resolve/node-by-id.ts:19-20`                                                                         |
| E4  | `ok`              | The entity has no `get` that the schema serves.                            | 200 with `null`; nothing is invoked.                                                              | [requests.test.ts](../../test/requests.test.ts): "node of an entity whose get is hidden answers null and invokes nothing"            |
| E5  | `passed through`  | The `get` of the entity fails.                                             | The error in the GraphQL error form, on each field the batch served.                              | [failures.test.ts](../../test/failures.test.ts): "a failed reference get is a field-level error on each book field"                  |
| E6  | `ok`              | The `get` returns no row for the id: absent, or not visible to the caller. | 200 with `null` for that id.                                                                      | `packages/transport-graphql/src/resolve/node-by-id.ts:22-23`                                                                         |
| E7  | `ok`              | The `get` returns the row.                                                 | 200 with the row as an object of the entity's type; `nodes` answers one entry per id, in order.   | [requests.test.ts](../../test/requests.test.ts): "node reads an entity by the prefix of its public id"                               |

<!-- src: packages/transport-graphql/src/resolve/nodes-resolver.ts:17-25, packages/transport-graphql/src/resolve/node-by-id.ts:16-17, packages/transport-graphql/src/resolve/node-by-id.ts:18-20, packages/transport-graphql/src/resolve/node-by-id.ts:21, packages/transport-graphql/src/resolve/reference-loader.ts:34-37, packages/transport-graphql/src/resolve/node-by-id.ts:22-23, packages/transport-graphql/test/limits-pages.test.ts:111, packages/transport-graphql/test/requests.test.ts:153, packages/transport-graphql/test/failures.test.ts:236, packages/transport-graphql/test/requests.test.ts:134 -->

## Steps

- **S1** The gate already refuses a longer list; this check is the backstop that no read runs for a list above the bound.
- **S2** The prefix is everything before the last `_`.
- **S3** Prefixes are unique in an app, so the prefix names one entity.
- **S4** An entity whose `get` is switched off, or hidden from GraphQL, cannot be read through `node`.
- **S5** The row is read through the `get` of the entity and a loader that belongs to one request, so every `node` and `nodes` of one level is one call per entity.
- **S6** A loader batch holds at most the page maximum of the entity, and never more than 100 ids.
- **S7** The row comes back as an object with the type name of its entity; a value that is no object answers `null`.

<!-- src: packages/transport-graphql/src/resolve/nodes-resolver.ts:8-11, packages/transport-graphql/src/resolve/node-by-id.ts:9-23, packages/transport-graphql/src/resolve/reference-loader.ts:13, packages/transport-graphql/src/resolve/reference-loader.ts:46 -->

## Settings and limits

- At most 100 ids in one `nodes` field.
- At most 100 ids in one loader batch, and never more than the page maximum of the entity.

<!-- src: packages/transport-graphql/src/schema/nodes-bound-of.ts:2, packages/transport-graphql/src/resolve/reference-loader.ts:13, packages/transport-graphql/src/resolve/reference-loader.ts:46 -->

## Where to go next

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [Run a GraphQL operation](run-a-graphql-operation.md): the flow that runs this field.
- [Read a referenced row](read-a-referenced-row.md): the object beside a to-one reference.
- [Read a to-many relation](read-a-to-many-relation.md): a relation field of an entity.
- [Read one row by id](read-one-row-by-id.md): the query field of an entity by id.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
