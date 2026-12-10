# Decode an answer

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport codec turns the response of a call into one decoded outcome, a value or an error kind and code, that every transport must give alike.

<!-- src: packages/testing/src/conformance/transport/decode-answer.ts:18-39 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Run the transport conformance suites](run-the-transport-conformance-suites.md), [Send a call to a transport](send-a-call-to-a-transport.md).

## Diagram

```mermaid
flowchart TD
  START(["A codec calls decodeAnswer"])
  S1["Read the body as JSON or text"]
  S2{"Enveloped with ok true?"}
  S3{"Is it an error envelope?"}
  S4{"Not enveloped and status below 400?"}
  S5{"Is the body a record?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: ok"])
  E4(["E4: passed through"])
  E5(["E5: passed through"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3 ok
  class E2,E4,E5 err
```

## Endings

| End | Result           | When                                                                         | The caller receives                                                               | Proved by                                                           |
| --- | ---------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| E1  | `ok`             | `enveloped` is true and the body is a record with `ok` true.                 | A decoded value: `value` of the body and `accepted`, true when the status is 202. | `packages/testing/src/conformance/transport/decode-answer.ts:27-28` |
| E2  | `passed through` | The body is a record with `ok` false and a record `error`.                   | A decoded error: `kind` and `code` of `error`, each as text.                      | `packages/testing/src/conformance/transport/decode-answer.ts:29-30` |
| E3  | `ok`             | `enveloped` is false and the status is below 400.                            | A decoded value: the parsed body and `accepted`, true when the status is 202.     | `packages/testing/src/conformance/transport/decode-answer.ts:31-32` |
| E4  | `passed through` | The body is a record, as a problem document is, and no earlier case applies. | A decoded error: `kind` and `code` of the body, each as text.                     | `packages/testing/src/conformance/transport/decode-answer.ts:33-34` |
| E5  | `passed through` | The body is empty or not a record.                                           | A decoded error of kind `unparsed` with the status as its code.                   | `packages/testing/src/conformance/transport/decode-answer.ts:35-36` |

<!-- src: packages/testing/src/conformance/transport/decode-answer.ts:27-37 -->

## Steps

- **S1** The body is read as text; an empty text is no body, a text that parses is its JSON value, and any other text stays text.
- **S2** The invocation protocol wraps a value and an error in an envelope; the host answers its own errors, such as no tenant or a failed origin check, in the envelope on every route.
- **S3** An envelope with `ok` false carries the error in `error`.
- **S4** The REST transport answers the value as the body.
- **S5** The REST transport answers an error as a problem document, which holds `kind` and `code`.
  Every result keeps the response and the parsed body next to the decoded outcome, for the facts that only one transport has.

<!-- src: packages/testing/src/conformance/transport/decode-answer.ts:8-16, packages/testing/src/conformance/transport/decode-answer.ts:22-38 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/conformance/transport/decode-answer.ts:22-39 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
