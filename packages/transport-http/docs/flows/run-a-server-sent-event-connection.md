# Run a server-sent event connection

<!-- page: template=flow-page/1 head=a1eff492 -->

The connection of a subscription stream queues the bytes for the client and cuts a client that does not read, so it holds neither memory nor a socket.

<!-- src: packages/transport-http/src/sse-connection.ts:13-23 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Serve a subscription stream](serve-a-subscription-stream.md).

## Diagram

```mermaid
flowchart TD
  START(["The carrier uses the connection"])
  S1{"What reaches the connection?"}
  S2{"The connection is finished?"}
  S3["Queue the bytes"]
  S4{"Queue within maxBufferedBytes?"}
  S5{"The client reads within stallMs?"}
  S6["Queue the last frame and finish"]
  S7{"The client reads the rest within stallMs?"}
  E1(["E1: core.unavailable"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: closed with error"])
  E5(["E5: ended"])
  E6(["E6: peer left"])
  START --> S1
  S1 -->|"a write"| S2
  S1 -->|"an end or error frame"| S6
  S1 -->|"a goodbye"| S6
  S1 -->|"the client cancels"| E6
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| E4
  S6 --> S7
  S7 -->|"yes"| E5
  S7 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
  class E4,E5,E6 neutral
```

## Endings

| End | Result              | When                                                                                                                            | The caller receives                                                                                    | Proved by                                                                                                                                                                                                                                                                               |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`  | A write comes after the connection closed, ended or failed.                                                                     | The write rejects "The stream is closed."; the error is not retryable.                                 | `packages/transport-http/src/sse-connection.ts:9-11`                                                                                                                                                                                                                                    |
| E2  | `ok`                | After the write the queue holds at most `live.maxBufferedBytes`.                                                                | The write resolves at once.                                                                            | [subscribe-stall.test.ts](../../test/subscribe-stall.test.ts): "a write that drains before stallMs leaves no stall wait pending (the deadline, the heartbeat and the session check remain)"                                                                                             |
| E3  | `ok`                | The queue is above the bound and the client reads it down within `live.stallMs`.                                                | The write resolves when the queue is within the bound; its stall wait is released.                     | [subscribe-stall.test.ts](../../test/subscribe-stall.test.ts): "a write that drains before stallMs leaves no stall wait pending (the deadline, the heartbeat and the session check remain)"                                                                                             |
| E4  | `closed with error` | A write waits `live.stallMs` above the bound, or a finished body is not read to its end within `live.stallMs`.                  | The body errors, the socket is destroyed, the subscription is aborted and every waiting write rejects. | [subscribe-stall.test.ts](../../test/subscribe-stall.test.ts): "is closed at stallMs and not at stallMs - 1, and its subscription ends"; [subscribe-stall.test.ts](../../test/subscribe-stall.test.ts): "after the stream ended is closed at stallMs and not before, its queue dropped" |
| E5  | `ended`             | The carrier ends the stream with an `end` or `error` frame, or the host says goodbye, and the client reads the body to its end. | The frame is sent once, whatever the queue holds, then the body closes.                                | [subscribe-stall.test.ts](../../test/subscribe-stall.test.ts): "a client that reads an ended stream to its end leaves no wait pending"                                                                                                                                                  |
| E6  | `peer left`         | The client cancels the body.                                                                                                    | The subscription is aborted; waiting writes reject and nothing more is sent.                           | `packages/transport-http/src/sse-connection.ts:103-105`                                                                                                                                                                                                                                 |

<!-- src: packages/transport-http/src/sse-connection.ts:9-11, packages/transport-http/src/sse-connection.ts:112-123, packages/transport-http/src/sse-connection.ts:48-71, packages/transport-http/src/sse-connection.ts:124-145, packages/transport-http/src/sse-connection.ts:103-105, packages/transport-http/src/sse-connection.ts:164-167, packages/transport-http/test/subscribe-stall.test.ts:71, packages/transport-http/test/subscribe-stall.test.ts:42, packages/transport-http/test/subscribe-stall.test.ts:86, packages/transport-http/test/subscribe-stall.test.ts:102 -->

## Steps

- **S1** The body is a pull stream over a byte queue. A write is queued as text; an end or error frame comes from the carrier, a goodbye from the host's stop.
- **S2** After a close, an end or a failure, no write is taken.
- **S3** Each write adds its bytes to the queue.
- **S4** At most `live.maxBufferedBytes` wait in the queue before a write has to wait.
- **S5** The stall wait runs on the host's clock. A client that drains the queue ends it.
- **S6** An end or error frame is queued once and closes the stream; the subscription is aborted, so a stream the carrier ended never leaves its subscription to the hub. A goodbye queues `going_away`.
- **S7** The body must be read to its end within `live.stallMs` of finishing, or the connection is cut as in E4.

<!-- src: packages/transport-http/src/sse-connection.ts:79-108, packages/transport-http/src/sse-connection.ts:112-113, packages/transport-http/src/sse-connection.ts:72-77, packages/transport-http/src/sse-connection.ts:115-123, packages/transport-http/src/sse-connection.ts:138-145, packages/transport-http/src/sse-connection.ts:125-137, packages/transport-http/src/sse-connection.ts:164-167 -->

## Settings and limits

- `live.maxBufferedBytes`: option of `httpHost`, default `1048576`; bytes one connection queues for its client.
- `live.stallMs`: option of `httpHost`, default `30000`; how long a write may wait, and how long a finished body may stay unread.

<!-- src: packages/transport-http/src/create-http-host.ts:63-64 -->

## Where to go next

- [Serve a subscription stream](serve-a-subscription-stream.md): what ends the stream.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
