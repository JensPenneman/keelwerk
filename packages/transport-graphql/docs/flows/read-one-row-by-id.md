# Read one row by id

<!-- page: template=flow-page/1 head=a1eff492 -->

The query field of an entity by id runs the entity's `get` for that one id and answers the row, or `null` when it is absent or invisible.

<!-- src: packages/transport-graphql/src/resolve/get-one-resolver.ts:6-14, packages/transport-graphql/src/schema/query-fields-of.ts:88-94 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Resolve a node by id](resolve-a-node-by-id.md), [Build the query fields of an action](build-the-query-fields-of-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["A query asks for an entity by id"])
  S1[["Life of an action call"]]
  S2{"Does the get succeed?"}
  S3{"Does the output encode?"}
  S4{"Does the list hold a first row?"}
  E1(["E1: passed through"])
  E2(["E2: core.internal"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3,E4 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                 | The caller receives                                                                                        | Proved by                                                                                   |
| --- | ---------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The `get` of the entity fails.                                                       | The error in the GraphQL error form, on the field.                                                         | `packages/transport-graphql/src/resolve/run-query.ts:13-16`                                 |
| E2  | `core.internal`  | The output of the `get` does not fit its output node.                                | A field error: `extensions.code` `INTERNAL_SERVER_ERROR` and the public message; the cause is logged once. | `packages/transport-graphql/src/resolve/encode-output.ts:30-35`                             |
| E3  | `ok`             | The answer holds no row for the id: it does not exist, or the caller may not see it. | 200 with `null` for the field.                                                                             | [requests.test.ts](../../test/requests.test.ts): "the entity by id is the first of the get" |
| E4  | `ok`             | The answer holds a row for the id.                                                   | 200 with the row as an object of the entity's type.                                                        | `packages/transport-graphql/src/resolve/get-one-resolver.ts:12`                             |

<!-- src: packages/transport-graphql/src/resolve/run-query.ts:13-16, packages/transport-graphql/src/resolve/encode-output.ts:30-35, packages/transport-graphql/src/resolve/get-one-resolver.ts:9-12, packages/transport-graphql/test/requests.test.ts:189 -->

## Steps

- **S1** The field is named after the entity (`camel` of its ref) and takes one required argument `id`. The resolver sends `ids` with that one id to the generated `get`.
- **S2** A failure is thrown as the GraphQL error of the field.
- **S3** The output is encoded once into its wire form.
- **S4** The resolver reads the `list` member of the answer and takes its first entry; an answer without a list reads as `null`.

<!-- src: packages/transport-graphql/src/schema/query-fields-of.ts:88-94, packages/transport-graphql/src/resolve/get-one-resolver.ts:8-12, packages/transport-graphql/src/resolve/run-query.ts:13-17, packages/transport-graphql/src/resolve/encode-output.ts:14-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/resolve/get-one-resolver.ts:7-13 -->

## Where to go next

- [Build the query fields of an action](build-the-query-fields-of-an-action.md): where the field is added beside the `get` field.
- [Resolve a node by id](resolve-a-node-by-id.md): the same read by the prefix of a public id.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
