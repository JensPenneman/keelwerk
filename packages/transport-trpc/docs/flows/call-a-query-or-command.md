# Call a query or command

<!-- page: template=flow-page/1 head=a1eff492 -->

A procedure of a query or command decodes its input, runs the action as the caller's session and answers its output or its receipt.

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:113-138 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Answer a tRPC request](answer-a-trpc-request.md), [Open a tRPC WebSocket](open-a-trpc-websocket.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this transport adds.

## Diagram

```mermaid
flowchart TD
  START(["A procedure of a query or command runs"])
  S1{"Call runs on a socket?"}
  S2[["Admit a socket call"]]
  S3{"Call admitted?"}
  S4{"Input decodes?"}
  S5{"Action is a command?"}
  S6[["Check the command id of a command"]]
  S7[["Common steps of an action call"]]
  S8{"Common steps pass?"}
  S9{"Action returns without error?"}
  S10{"Receipt returned?"}
  S11{"Output fits its field node?"}
  E1(["E1: passed through"])
  E2(["E2: core.validation 400"])
  E3(["E3: shared"])
  E4(["E4: passed through"])
  E5(["E5: core.internal 500"])
  E6(["E6: ok, accepted 200"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 --> S7
  S7 --> S8
  S8 -->|"no"| E3
  S8 -->|"yes"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| S10
  S10 -->|"yes"| E6
  S10 -->|"no"| S11
  S11 -->|"no"| E5
  S11 -->|"yes"| E7
  click S2 href "admit-a-socket-call.md"
  click S6 href "check-the-command-id-of-a-command.md"
  click S7 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6,E7 ok
  class E2,E5 err
  class E1,E3,E4 neutral
  class S2,S6,S7 link
```

Links in the diagram: [Admit a socket call](admit-a-socket-call.md), [Check the command id of a command](check-the-command-id-of-a-command.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                  | The caller receives                                                                                 | Proved by                                                                                                                                                                                                                                                                                         |
| --- | ----------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through`  | A call on a socket is refused before it runs.         | The error of the admission on the call's id, in tRPC's error form.                                  | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a command over the socket is refused core.unsupported and reaches no invoker"                                                                                                                                                       |
| E2  | `core.validation` | The input does not decode against the action's input. | 400 with the issues of the input.                                                                   | [transformer.test.ts](../../test/transformer.test.ts): "bytes that are no unpadded base64url are refused as validation, never stored empty"                                                                                                                                                       |
| E3  | `shared`          | Shared endings of every action call.                  | See [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).                  | none                                                                                                                                                                                                                                                                                              |
| E4  | `passed through`  | The action returns its own error.                     | The status of its tRPC code and `data.keelwerk`; a stale version or state is `PRECONDITION_FAILED`. | [errors.test.ts](../../test/errors.test.ts): "PRECONDITION_FAILED for a stale ifVersion"                                                                                                                                                                                                          |
| E5  | `core.internal`   | The output does not fit its field node.               | 500: the title of its kind only; the cause is logged once.                                          | none                                                                                                                                                                                                                                                                                              |
| E6  | `ok, accepted`    | The action answered a command with a receipt.         | 200 with `commandId` and `status`.                                                                  | [streams.test.ts](../../test/streams.test.ts): "Prefer: respond-async answers the receipt with preference-applied and the effects"; [trpc-client.test.ts](../../test/trpc-client.test.ts): "an either command with Prefer answers the receipt"                                                    |
| E7  | `ok`              | The action answered with its output.                  | 200 with the output in its wire form; under superjson, instants, dates and bytes arrive revived.    | [trpc-client.test.ts](../../test/trpc-client.test.ts): "@trpc/client calls a query, a command and a subscription through the host"; [streams-json-lines-commands.test.ts](../../test/streams-json-lines-commands.test.ts): "a command with no cookie hint carries its command id over JSON lines" |

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:35-38, packages/transport-trpc/src/router/invoke-procedure.ts:39-40, packages/transport-trpc/src/router/invoke-procedure.ts:53-68, packages/transport-trpc/src/router/invoke-procedure.ts:75-94, packages/transport-trpc/src/router/invoke-procedure.ts:97-111, packages/transport-trpc/src/errors/trpc-code-of.ts:25-34, packages/transport-trpc/test/socket-handler.test.ts:100, packages/transport-trpc/test/transformer.test.ts:97, packages/transport-trpc/test/errors.test.ts:58, packages/transport-trpc/test/streams.test.ts:197, packages/transport-trpc/test/trpc-client.test.ts:44, packages/transport-trpc/test/trpc-client.test.ts:11, packages/transport-trpc/test/streams-json-lines-commands.test.ts:107 -->

## Steps

- **S1** A call over a socket takes one of the socket's call slots before it waits on anything; the slot is given back however the call ends.
- **S2** The admission runs as its own flow.
- **S3** A refused call runs nothing.
- **S4** Under superjson the raw input is flattened to its wire form; core then decodes it once against the surface of the session's API version.
- **S5** Only a command carries a command id; a query carries none.
- **S6** The id check runs as its own flow. Without an `Idempotency-Key`, a command gets a generated UUID version 7.
- **S7** The invoker runs the action with the carrier transport `trpc`, the session, the request id, the `traceparent` and the preference `async` for a command only.
- **S8** Every ending of the common steps is answered as the error of the call.
- **S9** An error the invoker returns, or any value thrown on the way, becomes the error of its kind.
- **S10** A receipt marks the answer as accepted; the effects of the outcome travel in `Keelwerk-Effects`.
- **S11** The output keeps `$masked` members, applies the action's cookie hint and, under superjson, is revived.

<!-- src: packages/transport-trpc/src/router/invoke-procedure.ts:25-72, packages/transport-trpc/src/router/invoke-procedure.ts:97-111, packages/transport-trpc/src/mount/trpc-response-meta.ts:9-19 -->

## Settings and limits

- `transformer`: static option, `'superjson'` or `'json'`, default `'superjson'`; the wire form of inputs and outputs.
- Over a socket, the queries running at once are bounded by the host's call slots.

<!-- src: packages/transport-trpc/src/trpc-static-options.ts:2-7, packages/transport-trpc/src/mount/mount-trpc.ts:33, packages/transport-trpc/src/router/invoke-procedure.ts:33-35 -->

## Where to go next

- [Admit a socket call](admit-a-socket-call.md): a call that runs on a socket.
- [Check the command id of a command](check-the-command-id-of-a-command.md): a command carries a command id.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
