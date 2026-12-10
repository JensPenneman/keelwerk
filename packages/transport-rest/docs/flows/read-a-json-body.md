# Read a JSON body

<!-- page: template=flow-page/1 head=a1eff492 -->

A route that takes its input from the body reads it as JSON within the size limit, or refuses it.

<!-- src: packages/transport-rest/src/read-json-body.ts:13-37 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Decode a request](decode-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A route reads its body"])
  S1{"Declared length within the limit?"}
  S2["Read all the bytes"]
  S3{"Bytes within the limit?"}
  S4{"Body is empty?"}
  S5{"Media type is JSON?"}
  S6{"Text is valid UTF-8 JSON?"}
  E1(["E1: core.payload_too_large 413"])
  E2(["E2: core.payload_too_large 413"])
  E3(["E3: continues"])
  E4(["E4: core.malformed_request 400"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START,E3,E6 neutral
  class E1,E2,E4,E5 err
```

## Endings

| End | Result                   | When                                                                             | The caller receives                                                       | Proved by                                                                                                                                                                                                                                               |
| --- | ------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.payload_too_large` | The `Content-Length` header is above `maxBodyBytes`.                             | 413 problem; the body is not read.                                        | none                                                                                                                                                                                                                                                    |
| E2  | `core.payload_too_large` | The bytes read are above `maxBodyBytes`.                                         | 413 problem.                                                              | [requests-transport.test.ts](../../test/requests-transport.test.ts): "bodies: malformed JSON is 400, too large is 413, other media types are 400"; [config.test.ts](../../test/config.test.ts): "the body limit of the backend is the one REST applies" |
| E3  | `continues`              | The body has no bytes.                                                           | The call goes on with no body.                                            | none                                                                                                                                                                                                                                                    |
| E4  | `core.malformed_request` | The media type is neither `application/json` nor `application/merge-patch+json`. | 400: "The body must be application/json or application/merge-patch+json." | [requests-transport.test.ts](../../test/requests-transport.test.ts): "bodies: malformed JSON is 400, too large is 413, other media types are 400"                                                                                                       |
| E5  | `core.malformed_request` | The bytes are not valid UTF-8 or not valid JSON.                                 | 400: "The body is not valid JSON."                                        | [requests-transport.test.ts](../../test/requests-transport.test.ts): "bodies: malformed JSON is 400, too large is 413, other media types are 400"                                                                                                       |
| E6  | `continues`              | The body is valid JSON.                                                          | The call goes on with the parsed value.                                   | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a POST query takes the same members as a JSON body"                                                                                                                                   |

<!-- src: packages/transport-rest/src/read-json-body.ts:14-36, packages/transport-rest/test/requests-transport.test.ts:18-41, packages/transport-rest/test/config.test.ts:25, packages/transport-rest/test/requests-queries.test.ts:56 -->

## Steps

- **S1** The declared length is checked first, so a body that announces itself as too large is never read.
- **S2** The whole body is read as bytes before its size is checked again, because a header can be missing or wrong.
- **S5** The media type is the part before the first `;`, trimmed and in lower case.

<!-- src: packages/transport-rest/src/read-json-body.ts:14-26 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of a request body.

<!-- src: packages/transport-rest/src/rest-transport.ts:16 -->

## Where to go next

- [Decode a request](decode-a-request.md): the flow that reads the body.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
