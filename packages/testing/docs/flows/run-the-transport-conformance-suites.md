# Run the transport conformance suites

<!-- page: template=flow-page/1 head=a1eff492 -->

A test file registers the shared suites for one transport and one codec; each case sends calls and fails when the transport answers differently from the others.

<!-- src: packages/testing/src/conformance/transport/describe-transport-conformance.ts:15-34, packages/testing/src/conformance/transport/describe-operator-conformance.ts:5-8 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test file calls describeTransportConformance"])
  S1["Register the case groups"]
  S2[["Decode an answer"]]
  S3{"Does the decoded outcome match?"}
  E1(["E1: refused at set-up"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| E2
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

| End | Result              | When                                                                                      | The caller receives                                                                               | Proved by                                                                                                    |
| --- | ------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| E1  | `refused at set-up` | An assertion of a case fails: the transport gives another outcome than the suite expects. | The assertion error of the case, in the group named `transport conformance:` and the target name. | `packages/testing/src/conformance/transport/describe-transport-conformance.ts:22-34`                         |
| E2  | `ok`                | Every case passes.                                                                        | The suite reports every case passed; running it once per codec shows that the transports agree.   | `packages/transport-http/test/conformance.test.ts:26`; `packages/transport-rest/test/conformance.test.ts:25` |

<!-- src: packages/testing/src/conformance/transport/describe-transport-conformance.ts:15-34, packages/transport-http/test/conformance.test.ts:26, packages/transport-rest/test/conformance.test.ts:25 -->

## Steps

- **S1** The call opens one `describe` named `transport conformance: <name>` with the groups values, errors, pagination, instance commands, masks, receipts, idempotency, concurrency, preconditions and browser, then further cases of the suite. The caller has booted the runtime and passes the host `fetch` and the codec in the target.
- **S2** Each case sends its call through the codec of the target, which decodes the answer to an `ok` value with its `accepted` flag, or to an error kind and code.
- **S3** The case compares the decoded outcome with the one every transport must give. `describeOperatorConformance` registers the operator-socket cases of the host the same way, under `operator socket:`; its codec must be the invocation protocol codec.

<!-- src: packages/testing/src/conformance/transport/describe-transport-conformance.ts:22-34, packages/testing/src/conformance/transport/describe-operator-conformance.ts:5-8, packages/testing/src/conformance/transport/send-call.ts:6-8 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/conformance/transport/describe-transport-conformance.ts:21-34 -->

## Where to go next

- [Decode an answer](decode-an-answer.md): the outcome a codec decodes.

- [Send a call to a transport](send-a-call-to-a-transport.md): how a case sends one call.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
