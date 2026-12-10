# Serve a live socket

<!-- page: template=flow-page/1 head=a1eff492 -->

An accepted `keelwerk.live.v1` socket opens its session with a hello, then carries subscriptions, invocations and pings until it ends.

<!-- src: packages/transport-http/src/serve-live-socket.ts:70-141, packages/transport-http/src/serve-live-socket.ts:143-172 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Accept a live socket](accept-a-live-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A live socket is accepted"])
  S1{"The hello arrives in time?"}
  S2{"Each message is valid and in order?"}
  S3{"The session of the hello opens?"}
  S4{"The welcome can be sent?"}
  S5{"An invoke has room in the queue?"}
  S6{"What ends the socket?"}
  E1(["E1: closed with error"])
  E2(["E2: closed with error"])
  E3(["E3: passed through"])
  E4(["E4: core.not_found"])
  E5(["E5: core.quota_exceeded"])
  E6(["E6: ok"])
  E7(["E7: ended"])
  E8(["E8: closed with error"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"peer closes"| E6
  S6 -->|"deadline"| E7
  S6 -->|"unexpected failure"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E4,E5 err
  class E1,E2,E3,E7,E8 neutral
```

## Endings

| End | Result                | When                                                                                                               | The caller receives                                                                                                                              | Proved by                                                                                                                                                                                                                                                                                                                       |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `closed with error`   | No hello arrives within `liveSocket.helloTimeoutMs`.                                                               | The socket closes with code 4000 and reason `hello_timeout`; its place is free.                                                                  | [live-socket-bounds.test.ts](../../test/live-socket-bounds.test.ts): "no hello within 10 s closes 4000"                                                                                                                                                                                                                         |
| E2  | `closed with error`   | A message is not text JSON of a known type, the first message is no hello, or a second hello arrives.              | The socket closes with code 4000 and reason `protocol_error`; no text of the message reaches a reason or a log.                                  | [live-socket-bounds.test.ts](../../test/live-socket-bounds.test.ts): "a second hello, a binary frame, invalid JSON or an unknown type closes 4000; neither reason nor log holds the text sent"                                                                                                                                  |
| E3  | `passed through`      | The session the hello asks for cannot open, or its slot is refused.                                                | An `error` message with the error, then the close, whose code follows the error kind and whose reason is the error code.                         | [live-socket-pending.test.ts](../../test/live-socket-pending.test.ts): "takes the tenant anonymous bound with a hello that brings no token, and is refused there when it is full"                                                                                                                                               |
| E4  | `core.not_found`      | The session's API version has no surface.                                                                          | An `error` message with "There is no such app.", then the close.                                                                                 | `packages/transport-http/src/send-welcome.ts:43`                                                                                                                                                                                                                                                                                |
| E5  | `core.quota_exceeded` | Invokes waiting reach `liveSocket.maxPendingInvokes`, or their text is above 4 times `liveSocket.maxMessageBytes`. | A `result` message for that id with the error "Too many invokes are waiting on this socket."; the invoke does not run and the socket stays open. | [live-socket-bounds.test.ts](../../test/live-socket-bounds.test.ts): "invokes above maxPendingInvokes answer core.quota_exceeded unrun"; [live-socket-floods.test.ts](../../test/live-socket-floods.test.ts): "invokes queued above four times maxMessageBytes of text answer core.quota_exceeded unrun, below the count bound" |
| E6  | `ok`                  | The peer closes the socket.                                                                                        | Every subscription is aborted and awaited, the slot is free and one log line holds the subscription count and close code.                        | [live-socket-life.test.ts](../../test/live-socket-life.test.ts): "every wait and listener is released however the socket ends"                                                                                                                                                                                                  |
| E7  | `ended`               | `live.maxDurationMs` has passed since the socket was accepted.                                                     | Each subscription ends `max_duration`, then the socket closes with code 1000.                                                                    | [live-socket-life.test.ts](../../test/live-socket-life.test.ts): "the maximum duration ends each subscription with end max_duration, then closes 1000"                                                                                                                                                                          |
| E8  | `closed with error`   | An unexpected failure is thrown while the socket runs.                                                             | The socket closes with code 1011 and reason `internal_error`; the log line holds the error code only.                                            | `packages/transport-http/src/serve-live-socket.ts:158-161`                                                                                                                                                                                                                                                                      |

<!-- src: packages/transport-http/src/serve-live-socket.ts:74-81, packages/transport-http/src/serve-live-socket.ts:85-89, packages/transport-http/src/serve-live-socket.ts:102-105, packages/transport-http/src/serve-live-socket.ts:109-115, packages/transport-http/src/send-welcome.ts:40-49, packages/transport-http/src/serve-live-socket.ts:40-53, packages/transport-http/src/serve-live-socket.ts:15-22, packages/transport-http/src/serve-live-socket.ts:158-171, packages/transport-http/test/live-socket-bounds.test.ts:56, packages/transport-http/test/live-socket-bounds.test.ts:67, packages/transport-http/test/live-socket-pending.test.ts:70, packages/transport-http/test/live-socket-bounds.test.ts:257, packages/transport-http/test/live-socket-floods.test.ts:157, packages/transport-http/test/live-socket-life.test.ts:151, packages/transport-http/test/live-socket-life.test.ts:132 -->

## Steps

- **S1** The timer starts when the socket opens and stops with the first hello.
- **S2** A message must be JSON text of the type `hello`, `subscribe`, `unsubscribe`, `invoke`, `ping` or `presence`. The first must be a hello. A message with a bad id (1 to 64 visible characters) closes the socket with 4000, and so does a hello with a bad member. A subscribe or invoke with a bad member is answered under its id and the socket stays open. A `presence` message is answered with a refusal (`core.not_implemented`) under its id and the socket stays open.
- **S3** The hello may carry a token, a backend, a tenant and an API version. A hello that names none keeps the upgrade's session; one that brings a token replaces the credentials of the upgrade. The invoker opens the session and a cookie session meets the origin rule of its tenant.
- **S4** The `welcome` message carries the principal, `heartbeatMs`, the API version, the surface hash and `protocol: 1`, followed by one `notice` for each deprecation.
- **S5** A `subscribe` starts a subscription; an `unsubscribe` ends it; a `ping` is answered with `pong`; an `invoke` joins a queue and runs in arrival order. A subscribe or an invoke the host refuses before it runs is answered under its id, and the socket stays open.
- **S6** However the socket ends, every subscription is aborted and awaited, the slot is released, and one log line records the connection id, the number of subscriptions started and the close code.

<!-- src: packages/transport-http/src/serve-live-socket.ts:74-82, packages/transport-http/src/parse-live-client-message.ts:47-103, packages/transport-http/src/open-socket-session.ts:49-116, packages/transport-http/src/send-welcome.ts:50-61, packages/transport-http/src/serve-live-socket.ts:90-135, packages/transport-http/src/serve-live-socket.ts:161-171 -->

## Settings and limits

- `liveSocket.helloTimeoutMs`: option of `httpHost`, default `10000`; the time a socket has to say hello.
- `liveSocket.maxPendingInvokes`: option of `httpHost`, default `32`; invokes waiting on one socket.
- `liveSocket.maxMessageBytes`: option of `httpHost`, default `maxBodyBytes`; the largest message, and a quarter of the text the invoke queue may hold.
- `liveSocket.maxSubscriptionsPerSocket`: option of `httpHost`, default `100`; subscriptions of one socket.
- `live.maxDurationMs`: option of `httpHost`, default `86400000`; the longest life of a socket.

<!-- src: packages/transport-http/src/create-http-host.ts:62, packages/transport-http/src/create-http-host.ts:78-86, packages/transport-http/src/serve-live-socket.ts:24-25 -->

## Where to go next

- [Accept a live socket](accept-a-live-socket.md): how the socket opens.
- [Stop the host](stop-the-host.md): a stop closes every socket with 1001.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
