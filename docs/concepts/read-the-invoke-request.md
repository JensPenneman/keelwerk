# Read the invoke request

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller's POST to `/_keelwerk/v1/invoke` is parsed into an invocation, its input is decoded, and the invocation goes to the invoker.

<!-- src: packages/transport-http/src/invoke-endpoint.ts:10-14, packages/transport-http/src/invoke-one.ts:61-74 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Route the request](route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller posts an invoke request"])
  S1{"Body is valid JSON?"}
  S2{"Item is an object?"}
  S3{"Action is a non-empty string?"}
  S4{"Command id given and reserved?"}
  S5{"Command id given and malformed?"}
  S6{"Prefer given and not sync or async?"}
  S7{"Action in the session's surface?"}
  S8{"Command action without a command id?"}
  S9["Make a UUIDv7 command id"]
  S10{"Input decodes over the input node?"}
  S11[["Admit and check an action call"]]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.command_id_reserved 422"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: core.malformed_request 400"])
  E7(["E7: core.validation 422"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| E1
  S2 -->|"yes"| S3
  S2 -->|"no"| E2
  S3 -->|"yes"| S4
  S3 -->|"no"| E3
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| S7
  S7 -->|"yes"| S8
  S7 -->|"no"| S11
  S8 -->|"yes"| S9
  S8 -->|"no"| S10
  S9 --> S10
  S10 -->|"yes"| S11
  S10 -->|"no"| E7
  S11 --> E8
  click S11 href "admit-and-check-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S11 link
```

Links in the diagram: [Admit and check an action call](admit-and-check-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.malformed_request` | The body is not valid JSON or not valid UTF-8. | 400 with the message "The body is not valid JSON." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "rejects malformed bodies with 400" |
| E2 | `core.malformed_request` | The item is not an object. | 400 with the issue "Expected an object." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "rejects malformed bodies with 400" |
| E3 | `core.malformed_request` | `action` is missing, not a string or empty. | 400 with the issue "Expected the reference of an action." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "rejects malformed bodies with 400" |
| E4 | `core.command_id_reserved` | `commandId` is in the form the kernel reserves for its own commands. | 422 with the message "A command id may not start with "kernel:": that form is reserved for the kernel." | [reserved-command-id.test.ts](../../packages/transport-http/test/reserved-command-id.test.ts): "in the form the kernel makes its own ids in is refused with core.command_id_reserved, and any other id passes" |
| E5 | `core.malformed_request` | `commandId` is neither a UUID of version 4 or 7 nor a ULID. | 400 with the issue "Expected a UUID of version 4 or 7, or a ULID." | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "refuses a command id that is no UUID of version 4 or 7 and no ULID, and says so" |
| E6 | `core.malformed_request` | `prefer` is neither `sync` nor `async`. | 400 with the issue "Expected 'sync' or 'async'." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "rejects malformed bodies with 400" |
| E7 | `core.validation` | The input does not decode over the action's input node. | 422 with the message "The input does not match the schema of the action." and its issues. | none |
| E8 | `continues` | Every check passes; an undeclared action keeps its input as given. | No answer is sent; the invocation goes on to [Admit and check an action call](admit-and-check-an-action-call.md). | none |

<!-- src: packages/transport-http/src/parse-json-body.ts:4-8, packages/transport-http/src/parse-invoke-request.ts:10-32, packages/core/src/ids/refuse-reserved-command-id.ts:13-18, packages/core/src/http/decode-action-input.ts:42, packages/core/src/http/input-mismatch-error.ts:7-16, packages/transport-http/src/invoke-one.ts:61-74, packages/transport-http/test/errors.test.ts:131, packages/transport-http/test/reserved-command-id.test.ts:14, packages/transport-http/test/protocol.test.ts:44 -->

## Steps

- **S1** The body is decoded as UTF-8 and parsed as JSON. Invalid UTF-8 takes the same refusal as invalid JSON.
- **S2** The parsed item must be an object.
- **S3** The `action` member must be a string that is not empty.
- **S4** A `commandId` in the form the kernel reserves for its own commands is refused.
- **S5** A `commandId` must be a UUID of version 4 or 7, or a ULID.
- **S6** When `prefer` is given, it must be `sync` or `async`.
- **S7** The action is found in the session's served surface. An action with no surface entry keeps its input as given.
- **S8** Only a command with no `commandId` gets a generated one.
- **S9** A UUIDv7 is made as the command id. For a single invocation the generated id is recorded.
- **S10** The input is decoded over the action's input node inside the invoke call. A decode failure is answered as a failed outcome.
- **S11** The invocation goes to the invoker with the carrier, the session, the request id, the command id, `prefer`, the traceparent and the signal.

<!-- src: packages/transport-http/src/invoke-endpoint.ts:10-14, packages/transport-http/src/parse-json-body.ts:4-8, packages/transport-http/src/parse-invoke-request.ts:10-38, packages/transport-http/src/invoke-one.ts:38-74 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/invoke-endpoint.ts:10-14, packages/transport-http/src/invoke-one.ts:38-74 -->

## Where to go next

- [Admit and check an action call](admit-and-check-an-action-call.md): the invocation the invoker admits and checks.
- [Shape and send the answer](shape-and-send-the-answer.md): the success and error answers.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
