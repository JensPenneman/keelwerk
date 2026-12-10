# Accept a live socket

<!-- page: template=flow-page/1 head=a1eff492 -->

A WebSocket upgrade to the live endpoint takes a slot and becomes a live socket, or the host refuses it before the handshake.

<!-- src: packages/transport-http/src/live-socket-endpoint.ts:7-27, packages/transport-http/src/accept-live-socket.ts:11-22 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

## Diagram

```mermaid
flowchart TD
  START(["A client upgrades to keelwerk.live.v1"])
  S1{"App has a websocket carrier?"}
  S2{"Host bound has a place?"}
  S3{"Deployment bound has room?"}
  S4{"The handshake is accepted?"}
  S5["Make the connection and keep it for stop"]
  S6[["Serve a live socket"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.quota_exceeded 429"])
  E3(["E3: core.concurrency_limited 429"])
  E4(["E4: core.malformed_request 400"])
  E5(["E5: upgraded 101"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> E5
  click S6 href "serve-a-live-socket.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
  class S6 link
```

Links in the diagram: [Serve a live socket](serve-a-live-socket.md).

## Endings

| End | Result                     | When                                                                                                                                                             | The caller receives                                                                        | Proved by                                                                                                                                                                                  |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.not_found`           | The app has no live carrier of the name `websocket`.                                                                                                             | 404: "There is no such endpoint."                                                          | `packages/transport-http/src/accept-live-socket.ts:29-36`                                                                                                                                  |
| E2  | `core.quota_exceeded`      | A bound of the host is full: sockets of the principal, of the tenant, anonymous sockets or all streams, or, for an anonymous caller, the sockets of its address. | 429: "Too many streams are open." before the handshake.                                    | [live-socket-limits.test.ts](../../test/live-socket-limits.test.ts): "stop at 20, the 21st is 429, and another address is let in"                                                          |
| E3  | `core.concurrency_limited` | The deployment-wide limit on a tenant's live connections refuses the socket.                                                                                     | 429 before the handshake; the host's own slot goes back.                                   | `packages/transport-http/src/take-stream-slot.ts:15-25`                                                                                                                                    |
| E4  | `core.malformed_request`   | The WebSocket library refuses the handshake.                                                                                                                     | 400: "The WebSocket handshake was refused."; the slot goes back.                           | `packages/transport-http/src/accept-live-socket.ts:88`                                                                                                                                     |
| E5  | `upgraded`                 | The handshake is accepted.                                                                                                                                       | 101 Switching Protocols with the subprotocol `keelwerk.live.v1`; the socket's life starts. | [live-socket-conformance.test.ts](../../test/live-socket-conformance.test.ts): "hello opens the session and welcome names the principal, the API version, the surface hash and protocol 1" |

<!-- src: packages/transport-http/src/accept-live-socket.ts:29-36, packages/transport-http/src/accept-live-socket.ts:41-58, packages/transport-http/src/take-stream-slot.ts:15-25, packages/transport-http/src/accept-live-socket.ts:83-90, packages/transport-http/src/accept-live-socket.ts:65-78, packages/transport-http/src/create-stream-limits.ts:61, packages/transport-http/test/live-socket-limits.test.ts:43, packages/transport-http/test/live-socket-conformance.test.ts:31 -->

## Steps

- **S1** The live carrier is the app's fill of the live carriers, named `websocket`.
- **S2** A signed-in caller takes one stream slot of its principal, tenant and the process. An anonymous caller counts against its address only, until its first message; when the sockets that have not said who they are fill the host's bound, the oldest of them is ended with `core.quota_exceeded`.
- **S3** The deployment-wide limit `core.liveConnections` counts a signed-in caller's socket as well.
- **S4** The upgrade offers the subprotocol `keelwerk.live.v1`; the host accepts it.
- **S5** The connection is made and kept in the host's list of sockets, so a stop can close it. The socket's life ends at the deadline `live.maxDurationMs` after this point.
- **S6** The socket reads its first message and the rest in the next page.

<!-- src: packages/transport-http/src/accept-live-socket.ts:29, packages/transport-http/src/accept-live-socket.ts:42-55, packages/transport-http/src/take-stream-slot.ts:4-9, packages/transport-http/src/accept-live-socket.ts:65-78, packages/transport-http/src/accept-live-socket.ts:108, packages/transport-http/src/live-socket-endpoint.ts:14-26, packages/transport-http/test/live-socket-pending.test.ts:110 -->

## Settings and limits

- `live.maxStreamsPerPrincipal`, `live.maxStreamsPerTenant`, `live.maxAnonymousStreamsPerTenant` and `live.maxStreams`: options of `httpHost`, defaults `20`, `1000`, `200` and `10000`; a socket counts as one stream.
- `live.maxDurationMs`: option of `httpHost`, default `86400000`; the longest life of a socket.

<!-- src: packages/transport-http/src/create-http-host.ts:62-68, packages/transport-http/src/live-socket-host-options.ts:1-5 -->

## Where to go next

- [Serve a live socket](serve-a-live-socket.md): the accepted socket reads its messages.
- [Accept a registered socket](accept-a-registered-socket.md): the same acceptance for a transport's subprotocol.
- [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md): how the host picks the endpoint.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
