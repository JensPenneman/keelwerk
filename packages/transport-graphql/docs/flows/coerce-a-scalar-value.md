# Coerce a scalar value

<!-- page: template=flow-page/1 head=a1eff492 -->

Each keelwerk scalar checks the JSON type of a value that enters or leaves the schema and passes it on unchanged.

<!-- src: packages/transport-graphql/src/schema/keelwerk-scalars.ts:23-47, packages/transport-graphql/src/schema/keelwerk-scalars.ts:60-117 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Build the schema of a surface](build-the-schema-of-a-surface.md), [Run a command field](run-a-command-field.md).

## Diagram

```mermaid
flowchart TD
  START(["A scalar meets a value"])
  S1{"Is the value a literal in the document?"}
  S2{"Is the scalar JSON or RichText?"}
  S3["Read a string or integer literal"]
  S4{"Does the value have the JSON type?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 ok
```

## Endings

| End | Result           | When                                                                                                              | The caller receives                                                                                                                          | Proved by                                                                                                       |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`             | The scalar is `JSON` or `RichText` and the value is a literal.                                                    | The literal as a plain JSON value, with no type check here.                                                                                  | `packages/transport-graphql/src/schema/keelwerk-scalars.ts:41-44`                                               |
| E2  | `ok`             | The value has the JSON type the scalar expects.                                                                   | The same value, unchanged, in both directions.                                                                                               | [requests.test.ts](../../test/requests.test.ts): "every value is encoded in its wire form, an enum as its name" |
| E3  | `passed through` | The value has another JSON type: a number for `Instant`, a string for `SafeInt`, an unsafe integer for `SafeInt`. | A GraphQL error "<Name> must be <expected>.", for example "SafeInt must be a safe integer."; the answer mapping gives it the one error form. | `packages/transport-graphql/src/schema/keelwerk-scalars.ts:29-34`                                               |

<!-- src: packages/transport-graphql/src/schema/keelwerk-scalars.ts:41-44, packages/transport-graphql/src/schema/keelwerk-scalars.ts:29-34, packages/transport-graphql/src/schema/keelwerk-scalars.ts:60-117, packages/transport-graphql/test/requests.test.ts:65 -->

## Steps

- **S1** A value comes from a variable, from a literal of the document or from an output; the scalar covers all three.
- **S2** `JSON` and `RichText` read a literal as untyped JSON.
- **S3** Any other scalar reads a string literal as a string and an integer literal as a number; every other literal kind has no value and fails the check.
- **S4** The checks are: a string for `Instant`, `LocalDate`, `TimeZone`, `BigInt`, `Decimal` and `Base64URL`; a safe integer for `SafeInt`; any value but `undefined` for `JSON` and `RichText`. The core decodes and validates the value afterwards.

<!-- src: packages/transport-graphql/src/schema/keelwerk-scalars.ts:40-45, packages/transport-graphql/src/schema/keelwerk-scalars.ts:41-44, packages/transport-graphql/src/schema/keelwerk-scalars.ts:49-58, packages/transport-graphql/src/schema/keelwerk-scalars.ts:11-13, packages/transport-graphql/src/schema/keelwerk-scalars.ts:60-117 -->

## Settings and limits

`SafeInt` holds integers up to 2^53 - 1 in absolute value.

<!-- src: packages/transport-graphql/src/schema/keelwerk-scalars.ts:80-85 -->

## Where to go next

- [Build the schema of a surface](build-the-schema-of-a-surface.md): the fixed types and scalars come first.
- [Map an answer to GraphQL form](map-an-answer-to-graphql-form.md): how the scalar error reaches the caller.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
