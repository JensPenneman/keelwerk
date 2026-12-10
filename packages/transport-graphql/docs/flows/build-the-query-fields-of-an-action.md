# Build the query fields of an action

<!-- page: template=flow-page/1 head=a1eff492 -->

A query action adds its fields to the `Query` type: the entity by id and the faithful `get` for a generated `get`, a connection for a page, else the derived output type.

<!-- src: packages/transport-graphql/src/schema/query-fields-of.ts:64-70 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Build the schema of a surface](build-the-schema-of-a-surface.md).

## Diagram

```mermaid
flowchart TD
  START(["The build asks for the fields of a query"])
  S1{"Is it the generated get of an entity?"}
  S2["Add the entity by id and the get field"]
  S3{"Is the output a page?"}
  S4{"Does an entity stand behind the page?"}
  S5["Use the connection type of the entity"]
  S6["Build a connection over a page item"]
  S7["Use the derived output type"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 --> E1
  S3 -->|"no"| S7
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S7 --> E2
  S5 --> E3
  S6 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
```

## Endings

| End | Result | When                                                 | The caller receives                                                                                                                                    | Proved by                                                                                                                                                                                                                                     |
| --- | ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The action is the generated `get` of an entity.      | Two fields: `<entity>(id: ID!)` answering the entity, and the root field of the `get` answering `<Type>GetResult` with `list`, `notFound` and `state`. | [requests.test.ts](../../test/requests.test.ts): "the entity by id is the first of the get"; [limits-pages.test.ts](../../test/limits-pages.test.ts): "a get field takes at most the page maxSize of its entity, and the bound itself passes" |
| E2  | `ok`   | The output is neither a page nor a get.              | One field answering the derived output type `<Name>Output`, with the arguments of the action.                                                          | [requests.test.ts](../../test/requests.test.ts): "a custom query takes its input members as arguments"                                                                                                                                        |
| E3  | `ok`   | The output is a page and an entity stands behind it. | One field answering a non-null `<Type>Connection` with `nodes`, `pageInfo`, `totalCount` and `queryState`.                                             | [schema.test.ts](../../test/schema.test.ts): "a generated query takes filter, sort and Relay arguments and no properties"; [schema.test.ts](../../test/schema.test.ts): "a command result is nullable and a connection is not"                |
| E4  | `ok`   | The output is a page that no entity stands behind.   | One field answering `<Name>Connection` over `<Name>Item`; its page size is the action's `maxSize`, else 100.                                           | `packages/transport-graphql/src/schema/query-fields-of.ts:28-62`                                                                                                                                                                              |

<!-- src: packages/transport-graphql/src/schema/query-fields-of.ts:88-101, packages/transport-graphql/src/schema/query-fields-of.ts:109-124, packages/transport-graphql/src/schema/query-fields-of.ts:103-108, packages/transport-graphql/src/schema/query-fields-of.ts:29-62, packages/transport-graphql/src/schema/get-result-type-of.ts:7-30, packages/transport-graphql/src/schema/connection-type-of.ts:12-38, packages/transport-graphql/test/requests.test.ts:189, packages/transport-graphql/test/limits-pages.test.ts:81, packages/transport-graphql/test/requests.test.ts:120, packages/transport-graphql/test/schema.test.ts:223, packages/transport-graphql/test/schema.test.ts:261 -->

## Steps

- **S1** A `get` of an entity whose `get` is switched off or hidden has no field here.
- **S2** `<entity>(id: ID!)` answers `null` when the row is absent or invisible; the `get` field is the faithful answer. Their arguments are the input members of the action.
- **S3** A generated or custom query with a page output answers a connection.
- **S4** An entity gives its connection type; a custom page gives its own.
- **S5** A connection has no `edges`: the kernel's page has no cursor for each row. `filter` and `sort` are typed from the entity, `first` and `last` are `Int`, and `properties` is never an argument.
- **S6** A custom page output is built as `<Name>Connection` over `<Name>Item`.
- **S7** Every other output uses the derived type; an enum hint names its enum. Every name goes through the member table.

<!-- src: packages/transport-graphql/src/schema/query-fields-of.ts:88, packages/transport-graphql/src/schema/query-fields-of.ts:89-94, packages/transport-graphql/src/schema/action-args-of.ts:21-70, packages/transport-graphql/src/schema/query-fields-of.ts:103-108, packages/transport-graphql/src/schema/connection-type-of.ts:6-9, packages/transport-graphql/src/schema/query-fields-of.ts:28-62, packages/transport-graphql/src/schema/query-fields-of.ts:109-117 -->

## Settings and limits

A custom page output without its own `maxSize` has a page size of 100 for the selection limits.

<!-- src: packages/transport-graphql/src/schema/query-fields-of.ts:26, packages/transport-graphql/src/schema/query-fields-of.ts:33 -->

## Where to go next

- [Read one row by id](read-one-row-by-id.md): the resolver of the entity by id.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): the build this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
