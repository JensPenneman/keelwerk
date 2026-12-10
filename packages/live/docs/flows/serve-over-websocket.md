# Serve a stream over a WebSocket

<!-- page: template=flow-page/1 head=a1eff492 -->

The `websocket` carrier sends the frames of one live stream as messages under the subscription's id on a socket the host shares.

<!-- src: packages/live/src/carriers/websocket/websocket-carrier.ts:41-124, packages/live/src/carriers/websocket/websocket-carrier.ts:143-155 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Subscribe to an entity](subscribe-to-an-entity.md), [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md), [Subscribe to pokes](subscribe-to-pokes.md), [Deliver pokes](deliver-pokes.md).

## Diagram

```mermaid
flowchart TD
  START(["A host serves a stream over a socket"])
  S1{"WebSocket connection with a subscription id?"}
  S2["Send the notices"]
  S3["Wait for the next event"]
  S4{"What comes first?"}
  S5{"Error is a retired version?"}
  S6{"Message can be built?"}
  S7{"Message fits the byte limit?"}
  S8["Send the message"]
  S9{"Frame is a reset?"}
  E1(["E1: core.internal 500"])
  E2(["E2: peer left"])
  E3(["E3: ended"])
  E4(["E4: ended"])
  E5(["E5: ended"])
  E6(["E6: closed with error"])
  E7(["E7: reset"])
  E8(["E8: reset"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"connection aborted"| E2
  S4 -->|"deadline"| E3
  S4 -->|"stream done"| E4
  S4 -->|"stream failed"| S5
  S4 -->|"frame"| S6
  S5 -->|"yes"| E5
  S5 -->|"no"| E6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E8
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"yes"| E7
  S9 -->|"no"| S3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4,E5,E6,E7,E8 neutral
  class E1 err
```

## Endings

| End | Result              | When                                                                                   | The caller receives                                                                                                                        | Proved by                                                                                                                                                                               |
| --- | ------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`     | The connection is not a WebSocket connection, or the options hold no `subscriptionId`. | 500: "The websocket carrier serves websocket connections and needs a subscription id." The promise of `serve` rejects and nothing is sent. | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "refuses a connection that is no websocket and options without a subscription id"                           |
| E2  | `peer left`         | The connection aborts, or the socket refuses a send.                                   | Nothing more is sent; the carrier returns the stream and `serve` resolves.                                                                 | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "an aborted connection or a refused send returns and returns the iterator; no wait stays pending"           |
| E3  | `ended`             | The subscription has run for `maxDurationMs`.                                          | An `end` message with the subscription's id and reason `max_duration`.                                                                     | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "the deadline ends the stream with end max_duration on the options clock"                                   |
| E4  | `ended`             | The stream finishes.                                                                   | An `end` message with reason `complete`.                                                                                                   | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "a finished stream ends complete; a failed one sends error under its id with the wire error of the options" |
| E5  | `ended`             | The stream fails with the error `core.api_version_retired`.                            | An `end` message with reason `version_retired`, not an error.                                                                              | `packages/live/src/carriers/websocket/websocket-carrier.ts:77-87`; `packages/core/src/live/end-reason-of-error.ts:5-9`                                                                  |
| E6  | `closed with error` | The stream fails with another error, or a frame cannot be built.                       | An `error` message under the id: the wire error of the options, or the public form with an empty request id.                               | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "a finished stream ends complete; a failed one sends error under its id with the wire error of the options" |
| E7  | `reset`             | The stream's own frame is a `reset`.                                                   | The `reset` message is the last message; no `end` follows.                                                                                 | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "a reset is the last message and no end follows it"                                                         |
| E8  | `reset`             | One message is larger than `maxBufferedBytes`.                                         | A `reset` message with reason `overflow` and the last token held as state; without a token, no state.                                      | [websocket-carrier.test.ts](../../test/carriers/websocket-carrier.test.ts): "an item above maxBufferedBytes ends with reset overflow and the last token held"                           |

<!-- src: packages/live/src/carriers/websocket/websocket-carrier.ts:30-35, packages/live/src/carriers/websocket/websocket-carrier.ts:66-123, packages/live/src/carriers/websocket/websocket-carrier.ts:143-155, packages/live/src/carriers/websocket/websocket-message-of.ts:3-21, packages/core/src/live/end-reason-of-error.ts:5-9, packages/live/test/carriers/websocket-carrier.test.ts:54, packages/live/test/carriers/websocket-carrier.test.ts:65, packages/live/test/carriers/websocket-carrier.test.ts:100, packages/live/test/carriers/websocket-carrier.test.ts:122, packages/live/test/carriers/websocket-carrier.test.ts:140, packages/live/test/carriers/websocket-carrier.test.ts:150 -->

## Steps

- **S1** The carrier serves connections of kind `websocket` and needs the `subscriptionId` option; every message carries that id.
- **S2** It sends a `notice` message for each notice in the options. It sends no welcome and no ping, and never closes the socket; the host does.
- **S3** The carrier asks the stream for its next frame and races it against the deadline and the connection.
- **S4** The first of these wins; a frame goes on to S6.
- **S5** Only the error `core.api_version_retired` ends the stream with a reason; every other error is sent as an `error` message.
- **S6** An item is a `data` message, with its state when the frame has one; `head`, `reset` and `gap` carry their members.
- **S7** The size of the message text in bytes is compared with `maxBufferedBytes`.
- **S8** Each message is one awaited send, so a socket that does not read stalls this loop and never the reader.
- **S9** A `reset` is the last message of its subscription; any other frame sets the token the next overflow reports.

<!-- src: packages/live/src/carriers/websocket/websocket-carrier.ts:61-123, packages/live/src/carriers/websocket/websocket-carrier.ts:143-155, packages/live/src/carriers/websocket/websocket-message-of.ts:3-21 -->

## Settings and limits

- `maxDurationMs` and `maxBufferedBytes`: options of the carrier, given by the host; the life of the subscription and the largest message.

<!-- src: packages/live/src/carriers/websocket/websocket-carrier.ts:58-60, packages/live/src/carriers/websocket/websocket-carrier.ts:101 -->

## Where to go next

- [Serve a stream over server-sent events](serve-over-sse.md): the same stream as events on a response.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
