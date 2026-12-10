# Serve a registered socket

<!-- page: template=flow-page/1 head=a1eff492 -->

An accepted socket of a transport runs the transport's handler, which speaks its own protocol, until the first message is late, a deadline passes, the handler fails or the peer leaves.

<!-- src: packages/transport-http/src/serve-registered-socket.ts:8-73 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Accept a registered socket](accept-a-registered-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A registered socket is accepted"])
  S1["Start the two timers"]
  S2["Call the handler open"]
  S3[["Open a session on a registered socket"]]
  S4{"What ends the socket?"}
  E1(["E1: closed with error"])
  E2(["E2: core.quota_exceeded"])
  E3(["E3: ended"])
  E4(["E4: closed with error"])
  E5(["E5: peer left"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no first message in time"| E1
  S4 -->|"evicted while waiting"| E2
  S4 -->|"deadline"| E3
  S4 -->|"handler throws"| E4
  S4 -->|"peer closes"| E5
  click S3 href "open-a-session-on-a-registered-socket.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 err
  class E1,E3,E4,E5 neutral
  class S3 link
```

Links in the diagram: [Open a session on a registered socket](open-a-session-on-a-registered-socket.md).

## Endings

| End | Result                | When                                                                                                      | The caller receives                                                                                                                                                           | Proved by                                                                                                                                                                                                     |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `closed with error`   | The handler has not opened the session within `liveSocket.helloTimeoutMs`.                                | The socket closes with the code and reason of its protocol: 4408 "Connection initialisation timeout" for `graphql-transport-ws`, 4000 `hello_timeout` for `keelwerk.trpc.v1`. | `packages/transport-http/src/serve-registered-socket.ts:28-35`                                                                                                                                                |
| E2  | `core.quota_exceeded` | The host's bound of waiting sockets is full and this is the oldest socket that has sent no first message. | The socket closes with code 1013 and reason `core.quota_exceeded`, with no frame before it; a socket whose first message came stays.                                          | [registered-socket-pending.test.ts](../../test/registered-socket-pending.test.ts): "a full count closes the oldest waiting socket of a transport 1013 with no frame, and spares one whose first message came" |
| E3  | `ended`               | `live.maxDurationMs` has passed since the socket was accepted.                                            | Every subscription is aborted, then the socket closes with code 1000 and reason `max_duration`.                                                                               | `packages/transport-http/src/serve-registered-socket.ts:36-40`                                                                                                                                                |
| E4  | `closed with error`   | The handler's `open` throws.                                                                              | The socket closes with code 1011 and reason `internal_error`; the log line holds the error code only.                                                                         | `packages/transport-http/src/serve-registered-socket.ts:58-60`                                                                                                                                                |
| E5  | `peer left`           | The peer closes the socket, or the handler closes it.                                                     | Every subscription is aborted and awaited, the slots are free and one log line holds the protocol, the subscription count and the close code.                                 | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a client that leaves while its deployment slot is taken gives both slots back when the take answers"                                      |

<!-- src: packages/transport-http/src/serve-registered-socket.ts:28-40, packages/transport-http/src/serve-registered-socket.ts:58-72, packages/transport-http/src/upgrade-table.ts:9-22, packages/transport-http/src/registered-socket-endpoint.ts:25-28, packages/transport-http/src/accept-live-socket.ts:44-54, packages/transport-http/test/registered-socket-pending.test.ts:17, packages/transport-http/test/registered-socket.test.ts:246 -->

## Steps

- **S1** One timer waits for the first message and stops when the handler opens the session. The other waits for the deadline `live.maxDurationMs` after the socket was accepted.
- **S2** The handler's `open` gets the web socket, the upgrade's context and the host's session for the socket. The web socket is the handler's side of the connection; the host owns the frames.
- **S3** The session of the first message, subscription slots and call slots come from the next page.
- **S4** However the socket ends, every subscription is aborted and awaited, the slot is released, every wait is released, and one log line records the end. A stop closes the socket with 1001.

<!-- src: packages/transport-http/src/serve-registered-socket.ts:28-56, packages/transport-http/src/serve-registered-socket.ts:61-72, packages/transport-http/src/web-socket-of.ts:14, packages/transport-http/test/registered-socket.test.ts:293 -->

## Settings and limits

- `liveSocket.helloTimeoutMs`: option of `httpHost`, default `10000`; the time a socket has to open its session.
- `live.maxDurationMs`: option of `httpHost`, default `86400000`; the longest life of a socket.

<!-- src: packages/transport-http/src/create-http-host.ts:62, packages/transport-http/src/create-http-host.ts:80 -->

## Where to go next

- [Open a session on a registered socket](open-a-session-on-a-registered-socket.md): the first message's credentials.
- [Stop the host](stop-the-host.md): a stop closes every socket with 1001.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
