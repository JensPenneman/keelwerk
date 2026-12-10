# Serve a subscription stream

<!-- page: template=flow-page/1 head=a1eff492 -->

The host serves the frames of a subscription on a server-sent event connection it owns, and ends the stream at a stop, a time limit, the end of the session or the client leaving.

<!-- src: packages/transport-http/src/serve-sse-stream.ts:22-128 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Open a subscription stream](open-a-subscription-stream.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscription stream opens"])
  S1["Build the connection and list it"]
  S2["Start the session check"]
  S3["Run the carrier with the welcome"]
  S4[["Run a server-sent event connection"]]
  S5{"What ends the stream?"}
  E1(["E1: ended"])
  E2(["E2: ended"])
  E3(["E3: core.unauthenticated"])
  E4(["E4: passed through"])
  E5(["E5: core.unavailable"])
  E6(["E6: ended"])
  E7(["E7: peer left"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"host stops"| E1
  S5 -->|"time limit"| E2
  S5 -->|"session expires"| E3
  S5 -->|"session check fails"| E4
  S5 -->|"check does not answer"| E5
  S5 -->|"version retired"| E6
  S5 -->|"client leaves"| E7
  click S4 href "run-a-server-sent-event-connection.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E5 err
  class E1,E2,E4,E6,E7 neutral
  class S4 link
```

Links in the diagram: [Run a server-sent event connection](run-a-server-sent-event-connection.md).

## Endings

| End | Result                 | When                                                                                                       | The caller receives                                                                    | Proved by                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended`                | The host stops, or had begun to stop while the stream opened.                                              | An `end` event with the reason `going_away`, then the body closes.                     | [subscribe.test.ts](../../test/subscribe.test.ts): "streams end going_away at stop"                                                                                                                                                                                                                                                 |
| E2  | `ended`                | `live.maxDurationMs` has passed since the stream opened.                                                   | An `end` event with the reason `max_duration`, then the body closes.                   | [subscribe.test.ts](../../test/subscribe.test.ts): "max_duration ends a stream"                                                                                                                                                                                                                                                     |
| E3  | `core.unauthenticated` | The session reaches its `expiresAt`, is already expired at the open, or a renewal holds other credentials. | One `error` event with `core.unauthenticated`, no item after it, and the slot is free. | [subscribe-session-ends.test.ts](../../test/subscribe-session-ends.test.ts): "renews into another subject: one error event core.unauthenticated"; [subscribe-expired.test.ts](../../test/subscribe-expired.test.ts): "a session already expired at the open gets one error event, no item, a free slot and a released subscription" |
| E4  | `passed through`       | The session check answers an error, or throws.                                                             | One `error` event that carries the error of the check, then the body closes.           | `packages/transport-http/src/serve-sse-stream.ts:66-82`                                                                                                                                                                                                                                                                             |
| E5  | `core.unavailable`     | The session check does not answer within `liveSocket.revalidateMs`.                                        | One `error` event with `core.unavailable`, then the body closes.                       | [subscribe-session-ends.test.ts](../../test/subscribe-session-ends.test.ts): "does not answer within one interval: one error event core.unavailable"                                                                                                                                                                                |
| E6  | `ended`                | The session check answers that the API version is retired.                                                 | One `end` event with the reason `version_retired` and no `error` event.                | [subscribe-session-ends.test.ts](../../test/subscribe-session-ends.test.ts): "answers a retired version with an end event version_retired and no error event"                                                                                                                                                                       |
| E7  | `peer left`            | The request aborts, for example because the client closes the connection.                                  | The subscription is aborted and the slot is free; nothing more is sent.                | `packages/transport-http/src/serve-sse-stream.ts:64`                                                                                                                                                                                                                                                                                |

<!-- src: packages/transport-http/src/serve-sse-stream.ts:63, packages/transport-http/src/serve-sse-stream.ts:66-82, packages/transport-http/src/serve-sse-stream.ts:87-95, packages/transport-http/src/serve-sse-stream.ts:98-116, packages/transport-http/src/keep-stream-session.ts:28-41, packages/transport-http/test/subscribe.test.ts:218, packages/transport-http/test/subscribe.test.ts:234, packages/transport-http/test/subscribe-session-ends.test.ts:39, packages/transport-http/test/subscribe-session-ends.test.ts:49, packages/transport-http/test/subscribe-session-ends.test.ts:56, packages/transport-http/test/subscribe-expired.test.ts:13 -->

## Steps

- **S1** The connection runs on the host's clock and timers and joins the host's open streams, so a stop ends it. The action joins the request's span.
- **S2** The session check runs every `liveSocket.revalidateMs` and at `expiresAt`. A chunk written at or after the expiry ends the stream and is dropped, however late the timer runs.
- **S3** The carrier gets the heartbeat, the time limit, the buffer bounds, the `welcome` with the API version, the surface hash and the protocol, and one `notice` for each deprecation.
- **S4** The connection queues the bytes and bounds a client that does not read, as the next page shows.
- **S5** Whatever ends the stream, the response finishes, the stream leaves the host's list and the slot goes back. A failure of the carrier is logged and never thrown.

<!-- src: packages/transport-http/src/serve-sse-stream.ts:47-61, packages/transport-http/src/serve-sse-stream.ts:75-96, packages/transport-http/src/serve-sse-stream.ts:97-116, packages/transport-http/src/serve-sse-stream.ts:117-125 -->

## Settings and limits

- `live.heartbeatMs`: option of `httpHost`, default `15000`; the silence before a `: ping` comment.
- `live.maxDurationMs`: option of `httpHost`, default `86400000`; the longest life of a stream.
- `liveSocket.revalidateMs`: option of `httpHost`, default `60000`; how often the session is checked, and how long a check may take.
- At most `1000` items wait in the carrier's buffer of one stream.

<!-- src: packages/transport-http/src/create-http-host.ts:61-62, packages/transport-http/src/create-http-host.ts:86, packages/transport-http/src/serve-sse-stream.ts:99-102 -->

## Where to go next

- [Run a server-sent event connection](run-a-server-sent-event-connection.md): the queue, the stall bound and the cut.
- [Stop the host](stop-the-host.md): a stop ends every stream with `going_away`.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
