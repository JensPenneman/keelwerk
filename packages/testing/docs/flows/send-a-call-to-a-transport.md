# Send a call to a transport

<!-- page: template=flow-page/1 head=a1eff492 -->

A conformance case sends one call through the codec of its target and gets the decoded outcome with the response it came from.

<!-- src: packages/testing/src/conformance/transport/send-call.ts:5-8 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Run the transport conformance suites](run-the-transport-conformance-suites.md).

## Diagram

```mermaid
flowchart TD
  START(["A case calls sendCall"])
  S1{"Does the codec answer?"}
  S2[["Decode an answer"]]
  E1(["E1: passed through"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  click S2 href "decode-an-answer.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class S2 link
```

Links in the diagram: [Decode an answer](decode-an-answer.md).

## Endings

| End | Result           | When                                          | The caller receives                                              | Proved by                                                     |
| --- | ---------------- | --------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| E1  | `passed through` | The codec or the fetch of the target rejects. | The rejection, unchanged.                                        | `packages/testing/src/conformance/transport/send-call.ts:6-8` |
| E2  | `ok`             | The codec returns.                            | A `Sent`: the decoded outcome, the response and the parsed body. | `packages/testing/src/conformance/transport/send-call.ts:7`   |

<!-- src: packages/testing/src/conformance/transport/send-call.ts:6-8, packages/transport-http/test/conformance.test.ts:26 -->

## Steps

- **S1** `sendCall` hands the target and the call to `codec.send`; the invocation protocol codec posts to its invoke path with the headers of the caller.
- **S2** The codec decodes the response.

<!-- src: packages/testing/src/conformance/transport/send-call.ts:6-8, packages/testing/src/conformance/transport/protocol-codec.ts:13-37 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/conformance/transport/send-call.ts:5-8 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
