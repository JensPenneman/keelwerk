# Write the schema file

<!-- page: template=flow-page/1 head=a1eff492 -->

The generator asks the adapter for one file per API version: the sorted SDL of the version's schema, kept in the repository and checked like every generated file.

<!-- src: packages/transport-graphql/src/sdl/sdl-artifact.ts:5-13, packages/transport-graphql/src/sdl/graphql-sdl-of.ts:4-7, packages/transport-graphql/src/create-graphql-adapter.ts:21 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Check a surface for GraphQL](check-a-surface-for-graphql.md).

## Diagram

```mermaid
flowchart TD
  START(["The generator asks for the artifacts"])
  S1{"Does the inspection find a problem?"}
  S2{"Did the build give a schema?"}
  S3{"Is the built schema valid?"}
  S4["Sort and print the schema"]
  S5["Name the file and its type"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result              | When                                                                  | The caller receives                                                                                                              | Proved by                                                                                                                                                                                                                                                                                   |
| --- | ------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The inspection of the surface finds a problem.                        | The call throws with the first problem: `<code>: <subject>: <message>`.                                                          | `packages/transport-graphql/src/schema/build-graphql-schema.ts:15-18`                                                                                                                                                                                                                       |
| E2  | `refused at set-up` | The inspection finds no problem and no schema comes out of the build. | The call throws: "The GraphQL schema of this surface was not built."                                                             | `packages/transport-graphql/src/schema/build-graphql-schema.ts:19-21`                                                                                                                                                                                                                       |
| E3  | `refused at set-up` | The built schema fails the schema validation of the GraphQL library.  | The call throws: "The GraphQL schema of this surface is invalid: <messages>".                                                    | `packages/transport-graphql/src/schema/assert-valid-schema.ts:9-14`                                                                                                                                                                                                                         |
| E4  | `ok`                | The schema builds and validates.                                      | One file artifact: path `generated/graphql/<app>/<version>.graphql`, content type `application/graphql`, the SDL as its content. | [sdl.test.ts](../../test/sdl.test.ts): "the adapter writes the SDL at generated/graphql/<app>/<version>.graphql with the printed schema as content"; [sdl.test.ts](../../test/sdl.test.ts): "is sorted, ends with one newline and declares the keelwerk scalars and the subscription types" |

<!-- src: packages/transport-graphql/src/schema/build-graphql-schema.ts:14-18, packages/transport-graphql/src/schema/build-graphql-schema.ts:19-21, packages/transport-graphql/src/schema/assert-valid-schema.ts:8-14, packages/transport-graphql/src/sdl/sdl-artifact.ts:6-13, packages/transport-graphql/test/sdl.test.ts:25, packages/transport-graphql/test/sdl.test.ts:37 -->

## Steps

- **S1** The inspection runs the cheap checks and the build of the check; see the linked page for the problems.
- **S2** The inspection returns a schema only when it finds no problem.
- **S3** A schema the library refuses is a defect of the projection.
- **S4** The print is lexicographically sorted, so the order of modules, entities, actions and fields never changes it. It uses LF line ends, ends with one newline and has no header.
- **S5** The file carries the app id and the API version in its path. `generate --check` compares it with the committed file like every generated file.

<!-- src: packages/transport-graphql/src/schema/build-graphql-schema.ts:13-18, packages/transport-graphql/src/schema/build-graphql-schema.ts:19-23, packages/transport-graphql/src/schema/assert-valid-schema.ts:4-14, packages/transport-graphql/src/sdl/graphql-sdl-of.ts:4-7, packages/transport-graphql/src/sdl/sdl-artifact.ts:5-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/sdl/sdl-artifact.ts:6-13 -->

## Where to go next

- [Check a surface for GraphQL](check-a-surface-for-graphql.md): the problems that stop the file.
- [Build the schema of a surface](build-the-schema-of-a-surface.md): how the schema itself is built.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
