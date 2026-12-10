# Serve a stream over server-sent events

<!-- page: template=flow-page/1 head=a1eff492 -->

The `sse` carrier writes the frames of one live stream to a server-sent events connection until the stream or the connection ends.

<!-- src: packages/live/src/carriers/sse/sse-carrier.ts:55-154, packages/live/src/carriers/sse/sse-carrier.ts:167-177 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Subscribe to an entity](subscribe-to-an-entity.md), [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md), [Subscribe to pokes](subscribe-to-pokes.md), [Deliver pokes](deliver-pokes.md).

## Diagram

```mermaid
flowchart TD
  START(["A host serves a stream over SSE"])
  S1{"Connection is an SSE connection?"}
  S2["Write retry, welcome and notices"]
  S3["Wait for the next event"]
  S4{"What comes first?"}
  S5["Write a ping"]
  S6{"Error is a retired version?"}
  S7{"Frame can be built?"}
  S8{"Frame fits the byte limit?"}
  S9["Write the frame"]
  S10{"Frame is a reset?"}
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
  S4 -->|"silence"| S5
  S4 -->|"stream done"| E4
  S4 -->|"stream failed"| S6
  S4 -->|"frame"| S7
  S5 --> S3
  S6 -->|"yes"| E5
  S6 -->|"no"| E6
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E8
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"yes"| E7
  S10 -->|"no"| S3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4,E5,E6,E7,E8 neutral
  class E1 err
```

## Endings

| End | Result              | When                                                             | The caller receives                                                                                                              | Proved by                                                                                                                                                                                                                                                                                           |
| --- | ------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`     | The connection is not a server-sent events connection.           | 500: "The sse carrier serves server-sent event connections only." The promise of `serve` rejects and nothing is written.         | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "is named sse and refuses a connection of another kind"                                                                                                                                                                             |
| E2  | `peer left`         | The connection aborts, or the connection refuses a write.        | Nothing more is written; the carrier returns the stream and `serve` resolves.                                                    | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "an aborted connection returns the stream"; [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "a write the connection refuses returns the stream"                                                                     |
| E3  | `ended`             | The connection has been open for `maxDurationMs`.                | An `end` event with reason `max_duration`.                                                                                       | [sse-carrier-time.test.ts](../../test/carriers/sse-carrier-time.test.ts): "end max_duration comes at exactly start + maxDurationMs and items do not move it"                                                                                                                                        |
| E4  | `ended`             | The stream finishes.                                             | An `end` event with reason `complete`.                                                                                           | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "a finished stream ends complete"                                                                                                                                                                                                   |
| E5  | `ended`             | The stream fails with the error `core.api_version_retired`.      | An `end` event with reason `version_retired`, not an error.                                                                      | `packages/live/src/carriers/sse/sse-carrier.ts:110-118`; `packages/core/src/live/end-reason-of-error.ts:5-9`                                                                                                                                                                                        |
| E6  | `closed with error` | The stream fails with another error, or a frame cannot be built. | An `error` event: the wire error of the options, or the public form with an empty request id.                                    | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "a stream error is written through wireError"; [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "a frame that cannot be built ends the stream with an error frame of the closed projection"                          |
| E7  | `reset`             | The stream's own frame is a `reset`.                             | The `reset` event is the last event; no `end` follows.                                                                           | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "a reset overflow with a state is the last frame, carries its id and no end follows"                                                                                                                                                |
| E8  | `reset`             | One frame is larger than `maxBufferedBytes`.                     | A `reset` event with reason `overflow` and the last token the client holds as state and id; without a token, no state and no id. | [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "an item larger than maxBufferedBytes ends with reset overflow, the last token and no end"; [sse-carrier.test.ts](../../test/carriers/sse-carrier.test.ts): "an oversized first item gives reset overflow without a state or an id" |

<!-- src: packages/live/src/carriers/sse/sse-carrier.ts:100-153, packages/live/src/carriers/sse/sse-carrier.ts:167-177, packages/live/src/carriers/sse/sse-frame-of.ts:9-23, packages/core/src/live/end-reason-of-error.ts:5-9, packages/live/test/carriers/sse-carrier.test.ts:8, packages/live/test/carriers/sse-carrier.test.ts:50, packages/live/test/carriers/sse-carrier.test.ts:85, packages/live/test/carriers/sse-carrier.test.ts:116, packages/live/test/carriers/sse-carrier.test.ts:139, packages/live/test/carriers/sse-carrier.test.ts:148, packages/live/test/carriers/sse-carrier.test.ts:163, packages/live/test/carriers/sse-carrier.test.ts:174, packages/live/test/carriers/sse-carrier.test.ts:180, packages/live/test/carriers/sse-carrier-time.test.ts:39 -->

## Steps

- **S1** The carrier serves connections of kind `sse` only.
- **S2** It writes `retry: 3000`, then a `welcome` event and the `notice` events when the options hold them.
- **S3** The carrier asks the stream for its next frame and races it against the heartbeat, the deadline and the connection.
- **S4** The first of these wins; a frame goes on to S7.
- **S5** After `heartbeatMs` of silence the carrier writes the comment `: ping`; the wait then starts again.
- **S6** Only the error `core.api_version_retired` ends the stream with a reason; every other error is written as an `error` event.
- **S7** An item is a `data` event whose `id` is its token; `head` and a `reset` with a state carry theirs; a `gap` carries none.
- **S8** The size of the event text in bytes is compared with `maxBufferedBytes`.
- **S9** A write resolves when the connection can take more, so a client that does not read stalls this loop and never the reader.
- **S10** A `reset` is the last event of its stream; any other frame sets the token the next overflow reports.

<!-- src: packages/live/src/carriers/sse/sse-carrier.ts:78-153, packages/live/src/carriers/sse/sse-carrier.ts:167-177, packages/live/src/carriers/sse/sse-frame-of.ts:9-23 -->

## Settings and limits

- `maxDurationMs`, `heartbeatMs` and `maxBufferedBytes`: options of the carrier, given by the host; the life of the connection, the silence before a ping, and the largest frame.
- `3000` milliseconds in the `retry` line; a fixed value.

<!-- src: packages/live/src/carriers/sse/sse-carrier.ts:71-76, packages/live/src/carriers/sse/sse-carrier.ts:92-97, packages/live/src/carriers/sse/sse-carrier.ts:18, packages/live/src/carriers/sse/sse-carrier.ts:133 -->

## Where to go next

- [Serve a stream over a WebSocket](serve-over-websocket.md): the same stream as messages on a socket.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
