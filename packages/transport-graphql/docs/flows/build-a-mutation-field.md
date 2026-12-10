# Build a mutation field

<!-- page: template=flow-page/1 head=a1eff492 -->

A command adds one `Mutation` field with one `input` argument and a result union of success, declared errors and, when it may run asynchronously, an accepted receipt.

<!-- src: packages/transport-graphql/src/schema/mutation-field-of.ts:10-21, packages/transport-graphql/src/schema/result-type-of.ts:37-42 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Build the schema of a surface](build-the-schema-of-a-surface.md).

## Diagram

```mermaid
flowchart TD
  START(["The build asks for a mutation field"])
  S1["Build the input type of the command"]
  S2{"Is some input member required?"}
  S3["Build the success member"]
  S4["Add a member for each declared error"]
  S5{"Does the command run only synchronously?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes: input required"| S3
  S2 -->|"no: input optional"| S3
  S3 --> S4
  S4 --> S5
  S5 -->|"yes"| E1
  S5 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                 | The caller receives                                                                       | Proved by                                                                                                                   |
| --- | ------ | ------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The command runs only synchronously. | A field answering a union of `<Name>Success` and one object type for each declared error. | [schema.test.ts](../../test/schema.test.ts): "a command that runs only synchronously has no CommandAccepted"                |
| E2  | `ok`   | The command may run asynchronously.  | The same union plus `CommandAccepted`.                                                    | [schema.test.ts](../../test/schema.test.ts): "loansLend answers a union of success, the declared error and CommandAccepted" |

<!-- src: packages/transport-graphql/src/schema/result-type-of.ts:75-83, packages/transport-graphql/test/schema.test.ts:211, packages/transport-graphql/test/schema.test.ts:184 -->

## Steps

- **S1** `<Name>Input` holds the input members, `commandId` and, for a command that runs either way, `prefer`. A foreign input is one `value: JSON!`; an update has its `patch` member typed `<Type>Patch`.
- **S2** The `input` argument is required when some member of the input is required.
- **S3** `<Name>Success` holds `result`, the output (the entity for a generated create, update, archive or restore), and `commandId`.
- **S4** An error code that the surface does not list gives no member; the check refuses it first.
- **S5** An `either` or asynchronous command has `CommandAccepted`; the field's resolver is the one the Run a command field page describes.

<!-- src: packages/transport-graphql/src/schema/command-input-of.ts:18-116, packages/transport-graphql/src/schema/mutation-field-of.ts:15-19, packages/transport-graphql/src/schema/result-type-of.ts:16-35, packages/transport-graphql/src/schema/result-type-of.ts:75-78, packages/transport-graphql/src/schema/result-type-of.ts:82 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/schema/mutation-field-of.ts:11-21 -->

## Where to go next

- [Run a command field](run-a-command-field.md): what the field does when a client runs it.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): the build this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
