# Stream a subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscription field subscribes through the invoker and sends every frame of the stream as a member of its event union, as server-sent events or over a WebSocket.

<!-- src: packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:25-34, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:35-120 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Run a GraphQL operation](run-a-graphql-operation.md), [Open a subscription socket](open-a-subscription-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscription field runs"])
  S1["Decode the arguments and note deprecations"]
  S2["Subscribe through the invoker"]
  S3{"First frame arrives without error?"}
  S4["Send each frame as an event member"]
  S5{"Is the request signal aborted?"}
  S6{"Does the frame source end or fail?"}
  E1(["E1: passed through"])
  E2(["E2: ok 200"])
  E3(["E3: passed through"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"goes on"| S4
  S6 -->|"ends"| E2
  S6 -->|"fails"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E2,E4 ok
```

## Endings

| End | Result           | When                                                                                                       | The caller receives                                                                    | Proved by                                                                                                                                |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The decode of the arguments, the subscribe call or the first frame fails; a malformed `after` is one case. | The error in the GraphQL error form, as the error of the operation; no event is sent.  | `packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:75-79`                                                               |
| E2  | `ok`             | The frame source ends.                                                                                     | The events sent so far; the stream closes.                                             | [stream-endings.test.ts](../../test/stream-endings.test.ts): "the endings of a stream through GraphQL over SSE"                          |
| E3  | `passed through` | The frame source fails after the first frame.                                                              | The stream's last item is the error in the GraphQL error form; the stream then closes. | `packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:99-104`                                                              |
| E4  | `ok`             | The request signal aborts: the client leaves or the answer ends.                                           | The invocation is aborted and the stream stops.                                        | [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "the request signal ends a stream: the invocation is aborted with it" |

<!-- src: packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:49-79, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:91-104, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:45-48, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:84-90, packages/transport-graphql/test/stream-endings.test.ts:23, packages/transport-graphql/test/subscription-gate.test.ts:170 -->

## Steps

- **S1** The arguments become the wire input, without the resume argument `after`. A deprecated action adds its notice to the first result.
- **S2** The invoker subscribes under the session of the request, with the transport set to `graphql`. A string `after` resumes the stream from that state token.
- **S3** The resolver awaits the first frame before it returns, so a refusal answers as the error of the operation. A failure of kind `unauthenticated` also asks the socket's session check to run.
- **S4** Each frame becomes a member of the `<Name>Event` union: an item, a head, a reset or a gap.
- **S5** The invocation is aborted when the request signal aborts, and the stream's `return` aborts it first.
- **S6** A failure after the first frame ends the stream with an error as its last item.

<!-- src: packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:17-23, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:52-74, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:40-44, packages/transport-graphql/src/subscriptions/event-member-of.ts:14-41, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:25-34, packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:99-104 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/subscriptions/subscribe-resolver.ts:35-120 -->

## Where to go next

- [Open a subscription socket](open-a-subscription-socket.md): the same field over a WebSocket.
- [Run a GraphQL operation](run-a-graphql-operation.md): the same field over HTTP.
- [Build a subscription field](build-a-subscription-field.md): how the field and its event union are built.
- [Map an answer to GraphQL form](map-an-answer-to-graphql-form.md): notices on the first result only.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
