# Build an entity type

<!-- page: template=flow-page/1 head=a1eff492 -->

An entity that a field returns becomes one object type that implements `Node`. It holds the readable fields, `_masked`, an object beside each reference and a connection for each to-many relation.

<!-- src: packages/transport-graphql/src/schema/entity-type-of.ts:27-34 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Build the schema of a surface](build-the-schema-of-a-surface.md), [Read a referenced row](read-a-referenced-row.md), [Read a to-many relation](read-a-to-many-relation.md).

## Diagram

```mermaid
flowchart TD
  START(["The build asks for an entity type"])
  S1{"Is the type already built?"}
  S2["Add the readable fields"]
  S3["Add the _masked field"]
  S4{"Is there a reference with a served get?"}
  S5[["Read a referenced row"]]
  S6{"Is there a relation with a served query?"}
  S7[["Read a to-many relation"]]
  S8{"Which problem do the names meet?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S8
  S8 -->|"none"| E2
  S8 -->|"name clash"| E3
  S8 -->|"two underscores"| E4
  S8 -->|"not a name"| E5
  click S5 href "read-a-referenced-row.md"
  click S7 href "read-a-to-many-relation.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E3,E4,E5 err
  class S5,S7 link
```

Links in the diagram: [Read a referenced row](read-a-referenced-row.md), [Read a to-many relation](read-a-to-many-relation.md).

## Endings

| End | Result              | When                                                                           | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                                    |
| --- | ------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                | The type of this name is built already for this entity.                        | The built type, returned again; nothing is built twice.                                                    | `packages/transport-graphql/src/schema/type-table-of.ts:76-91`                                                                                                                                                                               |
| E2  | `ok`                | The names of every member pass.                                                | An object type with every field, `_masked`, the reference objects and the relation connections that apply. | [schema.test.ts](../../test/schema.test.ts): "LoansLoan has nullable fields, ID! id, SafeInt! version, _masked and the book reference"; [check.test.ts](../../test/check.test.ts): "a hidden get leaves the scalar beside a reference alone" |
| E3  | `refused at set-up` | Two members take one name, such as two references whose objects take one name. | A problem with the code `nameCollision`; the first member is kept and the clash is recorded.               | [check-names.test.ts](../../test/check-names.test.ts): "two reference fields whose objects take one name are a collision"                                                                                                                    |
| E4  | `refused at set-up` | A member name starts with two underscores.                                     | A problem with the code `reservedName`; the member is left out.                                            | `packages/transport-graphql/src/schema/type-table-of.ts:33-40`                                                                                                                                                                               |
| E5  | `refused at set-up` | A member name is no GraphQL name.                                              | A problem with the code `unsupportedShape`; the member is left out.                                        | [check-member-names.test.ts](../../test/check-member-names.test.ts): "an entity field that is no GraphQL name is reported, never a crash"                                                                                                    |

<!-- src: packages/transport-graphql/src/schema/type-table-of.ts:76-91, packages/transport-graphql/src/schema/entity-type-of.ts:119, packages/transport-graphql/src/schema/type-table-of.ts:93-126, packages/transport-graphql/test/schema.test.ts:62, packages/transport-graphql/test/check.test.ts:146, packages/transport-graphql/test/check-names.test.ts:156, packages/transport-graphql/test/check-member-names.test.ts:94 -->

## Steps

- **S1** The memo of named types answers a type it holds. A type name that two different owners ask for is a collision, found when the problems are listed.
- **S2** Every field is nullable, because a rule may hide it on a row; `id` is `ID!` and `version` is `SafeInt!`.
- **S3** `_masked` lists the fields a rule hides from the caller on this row.
- **S4** A reference field that the caller can read gets an object beside it, only when the target entity has a `get` that the schema serves. A reference to the entity itself carries the note that the repeated-entity rule refuses its selection.
- **S5** The object is resolved through the loader of the request.
- **S6** A to-many relation gets a connection only when it names its `by` field, the target exists and the target's `query` is served.
- **S7** The connection runs one query of the target for each parent.
- **S8** Every name goes through the member table, so a clash or an unfit name is a problem of the check and no throw.

<!-- src: packages/transport-graphql/src/schema/type-table-of.ts:76-91, packages/transport-graphql/src/schema/entity-type-of.ts:46-62, packages/transport-graphql/src/schema/entity-type-of.ts:63-73, packages/transport-graphql/src/schema/entity-type-of.ts:74-90, packages/transport-graphql/src/schema/entity-type-of.ts:87, packages/transport-graphql/src/schema/entity-type-of.ts:91-118, packages/transport-graphql/src/schema/entity-type-of.ts:115, packages/transport-graphql/src/schema/entity-type-of.ts:119 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/schema/entity-type-of.ts:34-123 -->

## Where to go next

- [Read a referenced row](read-a-referenced-row.md): the resolver of a reference object.
- [Read a to-many relation](read-a-to-many-relation.md): the resolver of a relation field.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): the build this type belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
