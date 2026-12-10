# Read a GraphQL request body

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport reads the body of a POST as bounded text and parses it as JSON, before it looks at any query.

<!-- src: packages/transport-graphql/src/request/read-graphql-params.ts:20-47 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Answer a GraphQL request](answer-a-graphql-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A POST reaches the body step"])
  S1{"Is the content type application/json?"}
  S2{"Is the body within maxBodyBytes?"}
  S3{"Is the body valid UTF-8?"}
  S4{"Is the body valid JSON?"}
  S5{"Is a batch empty?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.payload_too_large 413"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.malformed_request 400"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
```

## Endings

| End | Result                   | When                                                         | The caller receives                                                                  | Proved by                                                                                                                                                                                                   |
| --- | ------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | The media type of `Content-Type` is not `application/json`.  | 400: "The content type must be application/json."                                    | [limits.test.ts](../../test/limits.test.ts): "a text/plain or form body is refused before execution"                                                                                                        |
| E2  | `core.payload_too_large` | The declared or the read body is larger than `maxBodyBytes`. | 413: "The request body is larger than <maxBodyBytes> bytes." The body is not parsed. | [limits.test.ts](../../test/limits.test.ts): "a body above maxBodyBytes is payload_too_large"; [limits.test.ts](../../test/limits.test.ts): "a body over the bound is refused without a content-length too" |
| E3  | `core.malformed_request` | The body is not strict UTF-8.                                | 400: "The request body is not valid UTF-8."                                          | `packages/transport-graphql/src/request/read-graphql-params.ts:13-17`                                                                                                                                       |
| E4  | `core.malformed_request` | The text is not JSON, or the request has no body.            | 400: "The request body is not valid JSON."                                           | [limits.test.ts](../../test/limits.test.ts): "an unparsable body, an empty batch and bad variables are malformed"                                                                                           |
| E5  | `core.malformed_request` | The JSON is an array with no item.                           | 400: "A batch must hold at least one request."                                       | [limits.test.ts](../../test/limits.test.ts): "an unparsable body, an empty batch and bad variables are malformed"                                                                                           |
| E6  | `continues`              | The body is one JSON value or a non-empty array.             | The call goes on to the check of each item.                                          | [limits.test.ts](../../test/limits.test.ts): "application/json with parameters is accepted"                                                                                                                 |

<!-- src: packages/transport-graphql/src/request/read-graphql-params.ts:31-34, packages/transport-graphql/src/request/read-graphql-params.ts:10-18, packages/core/src/http/read-bounded-body.ts:13-30, packages/transport-graphql/src/request/read-graphql-params.ts:36-41, packages/transport-graphql/src/request/read-graphql-params.ts:42-46, packages/transport-graphql/test/limits.test.ts:147, packages/transport-graphql/test/limits.test.ts:109, packages/transport-graphql/test/limits.test.ts:120, packages/transport-graphql/test/limits.test.ts:205, packages/transport-graphql/test/limits.test.ts:162 -->

## Steps

- **S1** The media type is compared in lower case; parameters such as `charset` are ignored. A form, multipart or `text/plain` body never reaches execution.
- **S2** The declared `Content-Length` is checked first, then the bytes as they arrive; the read stops at the first byte over the bound.
- **S3** The bytes are decoded as strict UTF-8.
- **S4** A request without a body reads as empty text, which is not JSON.
- **S5** A single JSON value is one request; an array is a batch.

<!-- src: packages/transport-graphql/src/request/read-graphql-params.ts:31-34, packages/core/src/http/read-bounded-body.ts:4-8, packages/transport-graphql/src/request/read-graphql-params.ts:10-18, packages/transport-graphql/src/request/read-graphql-params.ts:42-46 -->

## Settings and limits

- `maxBodyBytes`: setting, integer from `1024`, default `1048576`; the most bytes of a request body.

<!-- src: packages/transport-graphql/src/graphql-transport.ts:16, packages/transport-graphql/src/graphql-config-of.ts:4 -->

## Where to go next

- [Read the parameters of a request](read-the-parameters-of-a-request.md): the check of each request in the body.
- [Answer a GraphQL request](answer-a-graphql-request.md): the flow this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
