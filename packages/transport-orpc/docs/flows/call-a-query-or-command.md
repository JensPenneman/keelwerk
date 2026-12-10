# Call a query or command

<!-- page: template=flow-page/1 head=a1eff492 -->

A procedure of a query or command decodes its input, runs the action as the request's session and answers its output or its receipt.

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:69-103 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md), [Answer an oRPC request](answer-an-orpc-request.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this transport adds.

## Diagram

```mermaid
flowchart TD
  START(["A procedure of an action runs"])
  S1{"Input holds only wire types?"}
  S2{"Input fits its schema?"}
  S3{"Action is a command?"}
  S4[["Check the command id of a command"]]
  S5[["Common steps of an action call"]]
  S6{"Common steps pass?"}
  S7{"Action runs without error?"}
  S8{"Action returned a receipt?"}
  S9{"Output fits its field node?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.validation 422"])
  E3(["E3: shared"])
  E4(["E4: passed through"])
  E5(["E5: core.internal 500"])
  E6(["E6: ok, accepted 202"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| S9
  S9 -->|"no"| E5
  S9 -->|"yes"| E7
  click S4 href "check-the-command-id-of-a-command.md"
  click S5 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6,E7 ok
  class E1,E2,E5 err
  class E3,E4 neutral
  class S4,S5 link
```

Links in the diagram: [Check the command id of a command](check-the-command-id-of-a-command.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                   | When                                                                                             | The caller receives                                                                | Proved by                                                                                                                                                        |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | The input holds a `Date`, `Map`, `URL`, `RegExp`, `Blob`, `File` or a number that is not finite. | 400 with an issue at the path of the value.                                        | [wire.test.ts](../../test/wire.test.ts): "a value only oRPC revives is core.malformed_request with its path, on both serialisers"                                |
| E2  | `core.validation`        | The input does not fit the schema of the action.                                                 | 422 with the issues of the input.                                                  | [errors.test.ts](../../test/errors.test.ts): "an input that does not fit answers 422 core.validation with its issues"                                            |
| E3  | `shared`                 | Shared endings of every action call.                                                             | See [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md). | none                                                                                                                                                             |
| E4  | `passed through`         | The action returns its own error.                                                                | The error of the action with its own status and its wire error as data.            | [client.test.ts](../../test/client.test.ts): "a declared error is defined with its code and details"                                                             |
| E5  | `core.internal`          | The output does not fit its field node.                                                          | 500 with no success header and no cookie.                                          | [response-after-failure.test.ts](../../test/response-after-failure.test.ts): "an output that does not fit its node answers 500 with none of the success headers" |
| E6  | `ok, accepted`           | The action answered with a receipt.                                                              | 202 with the receipt.                                                              | [response-facts.test.ts](../../test/response-facts.test.ts): "an async command without Prefer answers 202 and names no preference"                               |
| E7  | `ok`                     | The action answered with a value.                                                                | 200 with the output; instants and dates in oRPC's types for the `orpc` serialiser. | [client.test.ts](../../test/client.test.ts): "a query answers Temporal values natively"                                                                          |

<!-- src: packages/transport-orpc/src/wire/wire-of-native.ts:51-57, packages/transport-orpc/src/router/invoke-procedure.ts:70-74, packages/transport-orpc/src/router/invoke-procedure.ts:77-88, packages/transport-orpc/src/router/invoke-procedure.ts:63-64, packages/transport-orpc/src/router/invoke-procedure.ts:89-102, packages/transport-orpc/test/wire.test.ts:88, packages/transport-orpc/test/errors.test.ts:83, packages/transport-orpc/test/client.test.ts:57, packages/transport-orpc/test/response-after-failure.test.ts:98, packages/transport-orpc/test/response-facts.test.ts:55, packages/transport-orpc/test/client.test.ts:32 -->

## Steps

- **S1** The input is put in its wire form: instants, dates, wide integers and bytes become their wire strings, sets become arrays; `undefined` members drop out.
- **S2** The input is decoded once against the action's schema; an action with no input skips this.
- **S3** Only a command carries a command id and a preference to run asynchronously.
- **S4** The command id runs as its own flow.
- **S5** The invoker runs the action with the carrier marked `orpc`, the session, the request id, the command id, `prefer` set to `async` when `Prefer` names `respond-async`, and `traceparent`.
- **S6** The common steps run as the linked page describes.
- **S7** A failure of the invoker is thrown as its taxonomy error and mapped by the error flow.
- **S8** A receipt skips the output; the call then records the command id, the replay mark and the effects for the headers.
- **S9** The output is encoded, masked members kept, and the cookie hint applied; cookies are kept only once the whole output is built.

<!-- src: packages/transport-orpc/src/wire/wire-of-native.ts:30-66, packages/transport-orpc/src/router/invoke-procedure.ts:70-76, packages/transport-orpc/src/router/invoke-procedure.ts:77-103, packages/transport-orpc/src/router/invoke-procedure.ts:49-66 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:69-103 -->

## Where to go next

- [Check the command id of a command](check-the-command-id-of-a-command.md): the call is a command.
- [Map an error to the wire](map-an-error-to-the-wire.md): the call raised an error.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the common steps of an action call.
- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
