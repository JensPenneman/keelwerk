# Read a referenced row

<!-- page: template=flow-page/1 head=a1eff492 -->

The object beside a to-one reference field reads its row through the request's loader: one `get` of the target entity serves every id of one level.

<!-- src: packages/transport-graphql/src/resolve/reference-resolver.ts:9-18, packages/transport-graphql/src/resolve/reference-loader.ts:23-48 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Resolve a node by id](resolve-a-node-by-id.md), [Build an entity type](build-an-entity-type.md).

## Diagram

```mermaid
flowchart TD
  START(["A reference object is selected"])
  S1{"Does the row hold an unmasked id?"}
  S2{"Does the entity have a served get?"}
  S3[["Life of an action call"]]
  S4{"Does the get succeed?"}
  S5{"Does the get list hold the id?"}
  E1(["E1: ok 200"])
  E2(["E2: core.internal"])
  E3(["E3: passed through"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  click S3 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E4,E5 ok
  class E2 err
  class S3 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                  | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                                       |
| --- | ---------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`             | The row holds no string id for the field, or its `$masked` list names the field.      | 200 with `null` for the object; the target is not read, even if the id is still in the row.                | [requests.test.ts](../../test/requests.test.ts): "a masked reference is null and the book is never read"; [requests.test.ts](../../test/requests.test.ts): "a reference the row names as masked is never loaded, even if its id is still there" |
| E2  | `core.internal`  | The batch runs and the entity has no `get` that the schema serves.                    | A field error: `extensions.code` `INTERNAL_SERVER_ERROR` and the public message; the cause is logged once. | `packages/transport-graphql/src/resolve/reference-loader.ts:30-33`                                                                                                                                                                              |
| E3  | `passed through` | The `get` of the entity fails.                                                        | The error in the GraphQL error form, on each reference field the batch served.                             | [failures.test.ts](../../test/failures.test.ts): "a failed reference get is a field-level error on each book field"                                                                                                                             |
| E4  | `ok`             | The `get` answers no row for the id: it does not exist, or the caller may not see it. | 200 with `null` for the object.                                                                            | [batching.test.ts](../../test/batching.test.ts): "a book that does not exist reads as null"                                                                                                                                                     |
| E5  | `ok`             | The `get` answers the row.                                                            | 200 with the row as an object of the entity's type.                                                        | [batching.test.ts](../../test/batching.test.ts): "a page of loans loads its books with one get"; [batching.test.ts](../../test/batching.test.ts): "a book reached twice in one request is read once"                                            |

<!-- src: packages/transport-graphql/src/resolve/reference-resolver.ts:14-16, packages/transport-graphql/src/resolve/reference-loader.ts:30-33, packages/transport-graphql/src/resolve/reference-loader.ts:34-37, packages/transport-graphql/src/resolve/reference-loader.ts:40-44, packages/transport-graphql/test/requests.test.ts:45, packages/transport-graphql/test/requests.test.ts:55, packages/transport-graphql/test/failures.test.ts:236, packages/transport-graphql/test/batching.test.ts:86, packages/transport-graphql/test/batching.test.ts:35, packages/transport-graphql/test/batching.test.ts:75 -->

## Steps

- **S1** The id comes from the encoded row, never from anywhere else. A masked reference reads as `null` also when the row still holds its id.
- **S2** The loader of the target entity belongs to one request. It reads the `get` that the schema serves for that entity.
- **S3** The loader calls the `get` with the ids of one execution level, under the session of the request and with the transport set to `graphql`.
- **S4** A failed `get` rejects every key of the batch, so each reference field carries its own error. A command clears the loaders of the request.
- **S5** The rows are matched to the ids in key order; an id without a row is `null`.

<!-- src: packages/transport-graphql/src/resolve/reference-resolver.ts:13-17, packages/transport-graphql/src/resolve/graphql-context-of.ts:35-42, packages/transport-graphql/src/resolve/invoke-action.ts:41-51, packages/transport-graphql/src/resolve/reference-loader.ts:34-37, packages/transport-graphql/src/resolve/graphql-context-of.ts:43-45, packages/transport-graphql/src/resolve/reference-loader.ts:38-44 -->

## Settings and limits

- At most 100 ids in one loader batch, and never more than the page maximum of the entity; a larger level makes several `get` calls.

<!-- src: packages/transport-graphql/src/resolve/reference-loader.ts:13, packages/transport-graphql/src/resolve/reference-loader.ts:46 -->

## Where to go next

- [Build an entity type](build-an-entity-type.md): where the reference object is added to the type.
- [Resolve a node by id](resolve-a-node-by-id.md): the same loader reads `node` and `nodes`.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
