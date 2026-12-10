# Size a response

<!-- page: template=flow-page/1 head=a1eff492 -->

A complete JSON or HTML answer gets a `content-length`, so the HTTP host sends it with a length and not in chunks.

<!-- src: packages/transport-graphql/src/mount/sized-response.ts:1-28 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Run a command field](run-a-command-field.md).

## Diagram

```mermaid
flowchart TD
  START(["Yoga hands over an answer"])
  S1{"Does the answer have a body?"}
  S2{"Does it carry a content-length?"}
  S3{"Is the type JSON or HTML?"}
  S4["Read the body in full"]
  S5["Copy the answer and set content-length"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
```

## Endings

| End | Result | When                                                                                          | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                    |
| --- | ------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The answer has no body.                                                                       | The same answer, unchanged.                                                                                | [sized-response.test.ts](../../test/sized-response.test.ts): "an answer without a body and one that has a length already"                                                                                                    |
| E2  | `ok`   | The answer has a `content-length` already.                                                    | The same answer, unchanged.                                                                                | [sized-response.test.ts](../../test/sized-response.test.ts): "an answer without a body and one that has a length already"                                                                                                    |
| E3  | `ok`   | The media type is not `application/json`, `application/graphql-response+json` or `text/html`. | The same answer, unchanged; event streams and multipart answers have no length.                            | [sized-response.test.ts](../../test/sized-response.test.ts): "text/event-stream"; [sized-response.test.ts](../../test/sized-response.test.ts): "application/json-seq"                                                        |
| E4  | `ok`   | The answer is a complete JSON or HTML body without a length.                                  | The answer with the byte length of its body in `content-length`; status, status text and headers are kept. | [sized-response.test.ts](../../test/sized-response.test.ts): "application/json"; [yoga-wire.test.ts](../../test/yoga-wire.test.ts): "the host serves JSON and GraphiQL answers with a content-length and no chunked framing" |

<!-- src: packages/transport-graphql/src/mount/sized-response.ts:13-19, packages/transport-graphql/src/mount/sized-response.ts:20-27, packages/transport-graphql/test/sized-response.test.ts:39, packages/transport-graphql/test/sized-response.test.ts:26, packages/transport-graphql/test/sized-response.test.ts:9, packages/transport-graphql/test/yoga-wire.test.ts:89 -->

## Steps

- **S1** A body of `null` means there is nothing to measure.
- **S2** The test is for the header, so a length that Yoga already wrote stays.
- **S3** The media type is read before any `;` parameter, in lower case.
- **S4** The body is read as bytes, whole, so the length is exact.
- **S5** The copy keeps the status, the status text and every header; only `content-length` is set.

<!-- src: packages/transport-graphql/src/mount/sized-response.ts:13-15, packages/transport-graphql/src/mount/sized-response.ts:15, packages/transport-graphql/src/mount/sized-response.ts:1, packages/transport-graphql/src/mount/sized-response.ts:9-12, packages/transport-graphql/src/mount/sized-response.ts:20, packages/transport-graphql/src/mount/sized-response.ts:21-27 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/mount/sized-response.ts:8-28 -->

## Where to go next

- [Answer a GraphQL request](answer-a-graphql-request.md): the flow whose answers are sized.
- [Run a command field](run-a-command-field.md): a mutation answer with its cookies is sized last.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
