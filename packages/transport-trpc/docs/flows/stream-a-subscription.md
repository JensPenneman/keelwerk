# Stream a subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

A procedure of a subscription streams the events of an action as frames, each one a tracked item or a control frame, and resumes from a state token.

<!-- src: packages/transport-trpc/src/router/subscribe-procedure.ts:55-104 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Answer a tRPC request](answer-a-trpc-request.md), [Open a tRPC WebSocket](open-a-trpc-websocket.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this transport adds.

## Diagram

```mermaid
flowchart TD
  START(["A procedure of a subscription runs"])
  S1{"Call runs on a socket?"}
  S2[["Admit a socket call"]]
  S3{"Admitted and slot free?"}
  S4["Split lastEventId from the input"]
  S5{"Input decodes?"}
  S6[["Common steps of an action call"]]
  S7{"Common steps pass?"}
  S8["Send each frame as one message"]
  S9{"Stream ends with an error?"}
  E1(["E1: passed through"])
  E2(["E2: core.validation 400"])
  E3(["E3: shared"])
  E4(["E4: passed through"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E3
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"yes"| E4
  S9 -->|"no"| E5
  click S2 href "admit-a-socket-call.md"
  click S6 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E2 err
  class E1,E3,E4 neutral
  class S2,S6 link
```

Links in the diagram: [Admit a socket call](admit-a-socket-call.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                                | The caller receives                                                                                                           | Proved by                                                                                                                                                                                                                                                                                                             |
| --- | ----------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through`  | A call on a socket is refused, or the socket has no free subscription slot.         | One error on the call's id, in tRPC's error form; the invoker is not reached.                                                 | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a subscription refused a slot is an error on its id and reaches no invoker"; [socket-closing.test.ts](../../test/socket-closing.test.ts): "after the mount began to close a query and a subscription are refused core.unavailable and reach no invoker" |
| E2  | `core.validation` | The input does not decode against the action's input.                               | 400 as one error event with `data.keelwerk` (data.httpStatus 400).                                                            | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "a subscription input that does not decode is refused as validation"                                                                                                                                                                               |
| E3  | `shared`          | Shared endings of every action call.                                                | See [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).                                            | none                                                                                                                                                                                                                                                                                                                  |
| E4  | `passed through`  | The subscription raises an error.                                                   | One error event with its tRPC code and `data.keelwerk`; the stream ends.                                                      | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "a refused subscription is one error event with data.keelwerk"; [socket-handler.test.ts](../../test/socket-handler.test.ts): "a subscription that fails unauthenticated asks for the session check"                                                |
| E5  | `ok`              | The subscription opens and ends when the client leaves or the host ends the stream. | 200 with frames: items as `{ data }`, tracked with `id` for a resumable action, and control frames `head`, `reset` and `gap`. | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "items are tracked with their state token"; [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "a non-resumable subscription carries no ids"                                                                                       |

<!-- src: packages/transport-trpc/src/router/subscribe-procedure.ts:71-74, packages/transport-trpc/src/router/subscribe-procedure.ts:75-77, packages/transport-trpc/src/router/subscribe-procedure.ts:78-96, packages/transport-trpc/src/router/subscribe-procedure.ts:97-103, packages/transport-trpc/src/router/subscribe-procedure.ts:38-53, packages/transport-trpc/test/socket-handler.test.ts:230, packages/transport-trpc/test/socket-closing.test.ts:11, packages/transport-trpc/test/subscriptions-sse.test.ts:117, packages/transport-trpc/test/subscriptions-sse.test.ts:94, packages/transport-trpc/test/socket-handler.test.ts:238, packages/transport-trpc/test/subscriptions-sse.test.ts:26, packages/transport-trpc/test/subscriptions-sse.test.ts:73 -->

## Steps

- **S1** A subscription over a socket first meets the admission; over HTTP the handler has already required `Accept: text/event-stream` and a single call.
- **S2** The admission runs as its own flow.
- **S3** A socket call takes one subscription slot, which is given back however the stream ends.
- **S4** tRPC merges `Last-Event-ID` into the input as `lastEventId`. A non-empty string becomes the state token to resume after; an empty or non-string value resumes nothing.
- **S5** Under superjson the input is flattened to its wire form; core then decodes it once.
- **S6** The invoker subscribes with the carrier transport `trpc`, the session, the request id and the `traceparent`.
- **S7** Every ending of the common steps is answered as the error of the call.
- **S8** An event is `{ data }`; an item of a resumable action with a state is tracked as `{ data, id }`. `head` and a `reset` with a state are tracked; `gap` and a `reset` without one are not.
- **S9** An error ends the stream as the error of its kind. On a socket, an `unauthenticated` error also asks for the session check.

<!-- src: packages/transport-trpc/src/router/subscribe-procedure.ts:14-26, packages/transport-trpc/src/router/subscribe-procedure.ts:28-53, packages/transport-trpc/src/router/subscribe-procedure.ts:62-104 -->

## Settings and limits

- Server-sent event stream: a ping every `15000` ms, and a maximum duration of `86400000` ms.
- `transformer`: static option, `'superjson'` or `'json'`, default `'superjson'`; under `'json'` an event with no value arrives as `null`.

<!-- src: packages/transport-trpc/src/router/build-trpc-router.ts:82, packages/transport-trpc/src/trpc-static-options.ts:2-7, packages/transport-trpc/src/router/subscribe-procedure.ts:46-49 -->

## Where to go next

- [Admit a socket call](admit-a-socket-call.md): a subscription that runs on a socket.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
