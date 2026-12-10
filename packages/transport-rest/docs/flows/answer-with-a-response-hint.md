# Answer with a response hint

<!-- page: template=flow-page/1 head=a1eff492 -->

An action that declares a response hint answers with no body, a redirect, or raw bytes instead of JSON.

<!-- src: packages/transport-rest/src/encode-response.ts:35-72 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Encode an answer](encode-an-answer.md).

## Diagram

```mermaid
flowchart TD
  START(["An action has a response hint"])
  S1{"Hint kind?"}
  S2{"Output has the redirect member?"}
  S3{"Output has bytes or text at the member?"}
  E1(["E1: ok 204"])
  E2(["E2: core.internal 500"])
  E3(["E3: ok 302"])
  E4(["E4: core.internal 500"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"empty"| E1
  S1 -->|"redirect"| S2
  S1 -->|"raw or download"| S3
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  S3 -->|"no"| E4
  S3 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E1,E3,E5 ok
  class E2,E4 err
```

## Endings

| End | Result          | When                                                                      | The caller receives                                                   | Proved by                                                                                        |
| --- | --------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| E1  | `ok`            | The hint is `empty`.                                                      | 204 with no body, or the status of the hint.                          | [extras-responses.test.ts](../../test/extras-responses.test.ts): "raw, redirect and empty hints" |
| E2  | `core.internal` | The hint is `redirect` and the output member is not a string.             | 500 problem: "The output has no '<from>' to redirect to."             | none                                                                                             |
| E3  | `ok`            | The hint is `redirect` and the member is a string.                        | 302, or the status of the hint, with `Location` set to the member.    | [extras-responses.test.ts](../../test/extras-responses.test.ts): "raw, redirect and empty hints" |
| E4  | `core.internal` | The hint is `raw` or `download` and the member is neither bytes nor text. | 500 problem: "The output has no '<from>' to send."                    | none                                                                                             |
| E5  | `ok`            | The hint is `raw` or `download` and the member holds bytes or text.       | 200 with the member as the body, `Content-Type` and `Content-Length`. | [extras-responses.test.ts](../../test/extras-responses.test.ts): "raw, redirect and empty hints" |

<!-- src: packages/transport-rest/src/encode-response.ts:35-72, packages/transport-rest/test/extras-responses.test.ts:7 -->

## Steps

- **S1** The cookie hint of the action applies before the hint kind, so its cookies go on every kind of answer.
- **S3** `raw` sends the content type the hint names. `download` sends `application/octet-stream` and adds `Content-Disposition: attachment`.

<!-- src: packages/transport-rest/src/encode-response.ts:234-237, packages/transport-rest/src/encode-response.ts:51-69 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-rest/src/encode-response.ts:35-72 -->

## Where to go next

- [Encode an answer](encode-an-answer.md): the flow that reaches this page.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
