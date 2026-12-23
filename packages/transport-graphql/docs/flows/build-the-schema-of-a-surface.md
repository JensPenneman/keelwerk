# Build the schema of a surface

<!-- page: template=flow-page/1 head=a1eff492 -->

The check and the mount build the GraphQL schema of one API version. It holds its root and fixed types, its action fields and the entity types they return.

<!-- src: packages/transport-graphql/src/schema/draft-graphql-schema.ts:59-68, packages/transport-graphql/src/check/inspect-graphql-surface.ts:14-40 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Check a surface for GraphQL](check-a-surface-for-graphql.md), [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md), [Write the schema file](write-the-schema-file.md).

## Diagram

```mermaid
flowchart TD
  START(["The check builds a schema"])
  S1["Add the node and nodes fields"]
  S2{"Does a served action write?"}
  S3{"Does a subscription have a shape event?"}
  S4["Register the fixed types and scalars"]
  S5[["Build the query fields of an action"]]
  S6[["Build a mutation field"]]
  S7[["Build a subscription field"]]
  S8[["Build an entity type"]]
  S9["Create the schema and resolve every type"]
  S10{"Which problem did the build meet?"}
  E1(["E1: ok"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  START --> S1
  S1 --> S2
  S2 -->|"yes: add Mutation"| S3
  S2 -->|"no"| S3
  S3 -->|"yes: add Subscription"| S4
  S3 -->|"no"| S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 -->|"none"| E1
  S10 -->|"name clash"| E2
  S10 -->|"two underscores"| E3
  S10 -->|"not a name"| E4
  click S5 href "build-the-query-fields-of-an-action.md"
  click S6 href "build-a-mutation-field.md"
  click S7 href "build-a-subscription-field.md"
  click S8 href "build-an-entity-type.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4 err
  class S5,S6,S7,S8 link
```

Links in the diagram: [Build the query fields of an action](build-the-query-fields-of-an-action.md), [Build a mutation field](build-a-mutation-field.md), [Build a subscription field](build-a-subscription-field.md), [Build an entity type](build-an-entity-type.md).

## Endings

| End | Result              | When                                                                                                            | The caller receives                                                                                             | Proved by                                                                                                                                                                                                                                                |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                | The build meets no problem.                                                                                     | The draft holds a projection that is fit to serve and an empty list of problems.                                | [check.test.ts](../../test/check.test.ts): "the transport fixture app has no problem"; [schema.test.ts](../../test/schema.test.ts): "the built schema is valid"                                                                                          |
| E2  | `refused at set-up` | Two fields, arguments, types or enum values take one name, or a type name is taken by two different identities. | A problem with the code `nameCollision`, one for each subject, and the advice to set a hint or rename a member. | [check.test.ts](../../test/check.test.ts): "two actions with one field name are a name collision naming graphql.field"; [check-names.test.ts](../../test/check-names.test.ts): "two enum values with one GraphQL name are a name collision"              |
| E3  | `refused at set-up` | A member or an enum value has a name that starts with two underscores.                                          | A problem with the code `reservedName`; the member is left out of its type.                                     | [check-names.test.ts](../../test/check-names.test.ts): "an enum value whose name starts with two underscores is reserved"                                                                                                                                |
| E4  | `refused at set-up` | A member or an enum value has a name that is no GraphQL name.                                                   | A problem with the code `unsupportedShape`; the member is left out of its type.                                 | [check-names.test.ts](../../test/check-names.test.ts): "an enum value that is no GraphQL name is unsupported"; [check-member-names.test.ts](../../test/check-member-names.test.ts): "an entity field that is no GraphQL name is reported, never a crash" |

<!-- src: packages/transport-graphql/src/schema/draft-graphql-schema.ts:181-192, packages/transport-graphql/src/schema/type-table-of.ts:93-126, packages/transport-graphql/src/schema/type-table-of.ts:164-190, packages/transport-graphql/src/schema/type-table-of.ts:26-50, packages/transport-graphql/src/check/inspect-graphql-surface.ts:30-39, packages/transport-graphql/test/check.test.ts:26, packages/transport-graphql/test/schema.test.ts:149, packages/transport-graphql/test/check.test.ts:44, packages/transport-graphql/test/check-names.test.ts:29, packages/transport-graphql/test/check-names.test.ts:39, packages/transport-graphql/test/check-names.test.ts:47, packages/transport-graphql/test/check-member-names.test.ts:94 -->

## Steps

- **S1** `node` and `nodes` are the first two root fields of `Query`, read by the id of an entity.
- **S2** The `Mutation` root exists only when a served action is not a query. `graphql.expose: false` hides an action.
- **S3** The `Subscription` root and the stream types exist only when a subscription has a shape for its event. The check reports one that has none.
- **S4** The fixed types take their names first, so a derived type that wants one is a collision. The scalars are on the page Coerce a scalar value.
- **S5** Each query action adds its `Query` fields.
- **S6** Each command adds one `Mutation` field.
- **S7** Each subscription adds one `Subscription` field.
- **S8** An entity gets its object type only when a field returns its rows, so the schema holds no type for a row that no field serves.
- **S9** The schema resolves every field, argument and value of the types it reaches, and of the types a second identity built, so the problems are complete when the build returns.
- **S10** The build never throws for a clash. The mount or the generator refuses the first problem of the sorted list.

<!-- src: packages/transport-graphql/src/schema/draft-graphql-schema.ts:82-103, packages/transport-graphql/src/schema/draft-graphql-schema.ts:104-114, packages/transport-graphql/src/schema/draft-graphql-schema.ts:115-126, packages/transport-graphql/src/schema/draft-graphql-schema.ts:127-153, packages/transport-graphql/src/schema/draft-graphql-schema.ts:154-156, packages/transport-graphql/src/schema/draft-graphql-schema.ts:157-164, packages/transport-graphql/src/schema/draft-graphql-schema.ts:166-173, packages/transport-graphql/src/schema/draft-graphql-schema.ts:60-61, packages/transport-graphql/src/schema/entity-type-of.ts:34-38, packages/transport-graphql/src/schema/draft-graphql-schema.ts:174-180, packages/transport-graphql/src/schema/draft-graphql-schema.ts:41-57, packages/transport-graphql/src/schema/is-projected.ts:4-10 -->

## Settings and limits

At most 100 ids in one `nodes` field; the bound is part of the projection.

<!-- src: packages/transport-graphql/src/schema/nodes-bound-of.ts:2-10, packages/transport-graphql/src/schema/draft-graphql-schema.ts:188 -->

## Where to go next

- [Build an entity type](build-an-entity-type.md): the object type of an entity.
- [Build the query fields of an action](build-the-query-fields-of-an-action.md): the `Query` fields.
- [Build a mutation field](build-a-mutation-field.md): the `Mutation` field of a command.
- [Build a subscription field](build-a-subscription-field.md): the `Subscription` field.
- [Coerce a scalar value](coerce-a-scalar-value.md): the scalars of the fixed types.
- [Check a surface for GraphQL](check-a-surface-for-graphql.md): the problems the build reports.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
