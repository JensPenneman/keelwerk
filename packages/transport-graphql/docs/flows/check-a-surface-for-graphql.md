# Check a surface for GraphQL

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport names every problem an API surface has for GraphQL: shapes it cannot carry, unknown error codes, reserved names and name collisions.

<!-- src: packages/transport-graphql/src/check/check-graphql-surface.ts:4-12, packages/transport-graphql/src/check/inspect-graphql-surface.ts:14-40 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md).

## Diagram

```mermaid
flowchart TD
  START(["The host checks an API surface"])
  S1{"Shape or enum hint unsupported?"}
  S2{"Does a name hit a reserved name?"}
  S3{"Does an action declare an unknown error?"}
  S4["Build the schema draft"]
  S5{"Does the build report a problem?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| E4
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result              | When                                                                                                                                                             | The caller receives                                                                                              | Proved by                                                                                                                                                                                                                                                                                       |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | A custom input is no shape, a subscription event is no shape, a type name is no GraphQL name, an entity is missing, or an enum hint breaks a rule.               | A problem with the code `unsupportedShape`, the action or entity as its subject and the reason.                  | [check-names.test.ts](../../test/check-names.test.ts): "a type name from a hint that is no GraphQL name is unsupported, never a crash"; [check-enum-hints.test.ts](../../test/check-enum-hints.test.ts): "an enum hint on a member that is no enum of the output is unsupported, never a crash" |
| E2  | `refused at set-up` | A command input has `commandId` or `prefer`, a root field is `node` or `nodes`, a type name is fixed or starts with `__`, or error data has `code` or `message`. | A problem with the code `reservedName` and the reason, such as "The input member 'commandId' is reserved".       | [check.test.ts](../../test/check.test.ts): "a command input member named commandId is reserved"; [check-enum-hints.test.ts](../../test/check-enum-hints.test.ts): "an enum hint named after a fixed type is a reserved name, also where the schema lacks that root"                             |
| E3  | `refused at set-up` | An action lists an error code that the surface does not list.                                                                                                    | A problem with the code `unknownError`: "The action declares the error <code>, which the surface does not list." | [check.test.ts](../../test/check.test.ts): "an unknown declared error code is refused"                                                                                                                                                                                                          |
| E4  | `refused at set-up` | The build finds two types, fields, arguments or enum values with one name.                                                                                       | `nameCollision`: The problems of the build, without duplicates, sorted by code, subject and message.             | [check.test.ts](../../test/check.test.ts): "two actions with one field name are a name collision naming graphql.field"; [check-names.test.ts](../../test/check-names.test.ts): "every collision is reported in a stable order"                                                                  |
| E5  | `ok`                | No pass finds a problem.                                                                                                                                         | An empty list of problems; the built schema is kept for the mount.                                               | [check.test.ts](../../test/check.test.ts): "the transport fixture app has no problem"                                                                                                                                                                                                           |

<!-- src: packages/transport-graphql/src/check/graphql-unsupported-shapes.ts:21-57, packages/transport-graphql/src/check/graphql-enum-hints.ts:37-77, packages/transport-graphql/src/check/reserved-names.ts:18-67, packages/transport-graphql/src/check/unknown-errors.ts:6-20, packages/transport-graphql/src/check/inspect-graphql-surface.ts:30-39, packages/transport-graphql/test/check-names.test.ts:137, packages/transport-graphql/test/check-enum-hints.test.ts:77, packages/transport-graphql/test/check.test.ts:62, packages/transport-graphql/test/check-enum-hints.test.ts:143, packages/transport-graphql/test/check.test.ts:169, packages/transport-graphql/test/check.test.ts:44, packages/transport-graphql/test/check-names.test.ts:177, packages/transport-graphql/test/check.test.ts:26 -->

## Steps

- **S1** The pass looks at every action the schema serves or streams, and at the enum hints of the surface.
- **S2** The reserved names are `commandId` and `prefer` in a command input, the root fields `node` and `nodes`, the fixed types, names that start with `__`, and the members `code` and `message` of error data.
- **S3** An error code that an action declares must appear in the errors of the surface, so the result union can name its type.
- **S4** The four cheap passes all run. When any of them finds a problem, the answer holds the problems of all of them, and the schema is not built.
- **S5** The build runs only when the cheap passes find nothing. Its problems are made unique and sorted, so two processes, two API versions or a shuffled surface report the same list.

<!-- src: packages/transport-graphql/src/check/graphql-unsupported-shapes.ts:15-21, packages/transport-graphql/src/check/reserved-names.ts:9-13, packages/transport-graphql/src/check/unknown-errors.ts:5-7, packages/transport-graphql/src/check/inspect-graphql-surface.ts:24-39 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/check/inspect-graphql-surface.ts:23-40 -->

## Where to go next

- [Mount the GraphQL endpoint](mount-the-graphql-endpoint.md): a surface with a problem fails the start.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): the build whose problems the check names.
- [Write the schema file](write-the-schema-file.md): the file written once the check passes.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
