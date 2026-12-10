# Accept a registered socket

<!-- page: template=flow-page/1 head=a1eff492 -->

A client upgrades to a subprotocol a transport registered; the handler may refuse it, then the host accepts the socket like any live socket.

<!-- src: packages/transport-http/src/registered-socket-endpoint.ts:8-40, packages/transport-http/src/dispatch-upgrade.ts:61-76 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Register an upgrade](register-an-upgrade.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

## Diagram

```mermaid
flowchart TD
  START(["A client upgrades to a registered subprotocol"])
  S1{"The handler refuses the upgrade?"}
  S2[["Accept a live socket"]]
  S3{"The socket is accepted?"}
  S4["Start the life of the socket"]
  S5[["Serve a registered socket"]]
  E1(["E1: passed through"])
  E2(["E2: passed through"])
  E3(["E3: upgraded 101"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E3
  click S2 href "accept-a-live-socket.md"
  click S5 href "serve-a-registered-socket.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 neutral
  class S2,S5 link
```

Links in the diagram: [Accept a live socket](accept-a-live-socket.md), [Serve a registered socket](serve-a-registered-socket.md).

## Endings

| End | Result           | When                                                                                          | The caller receives                                                                                              | Proved by                                                                                                                                           |
| --- | ---------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The handler's `refuse` answers an error for the upgrade.                                      | The error's status before the handshake, for example 404 `core.not_found`; the handler's `open` is never called. | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a refusing handler is answered before the handshake"                            |
| E2  | `passed through` | The shared acceptance refuses: no websocket carrier, a bound is full, or the handshake fails. | The refusal of the page Accept a live socket: 404, 429 or 400, before the handshake.                             | `packages/transport-http/src/registered-socket-endpoint.ts:29`                                                                                      |
| E3  | `upgraded`       | The handshake is accepted.                                                                    | 101 Switching Protocols with the registered subprotocol; the socket's life starts.                               | [registered-socket.test.ts](../../test/registered-socket.test.ts): "the web socket delivers messages and one close event, and refuses binary sends" |

<!-- src: packages/transport-http/src/registered-socket-endpoint.ts:23-24, packages/transport-http/src/registered-socket-endpoint.ts:25-29, packages/transport-http/src/registered-socket-endpoint.ts:30-38, packages/transport-http/test/registered-socket.test.ts:17, packages/transport-http/test/registered-socket.test.ts:59 -->

## Steps

- **S1** Before the host takes any slot, it calls the handler's `refuse` with the upgrade's session, carrier and request. A handler without `refuse` never refuses here.
- **S2** The host has resolved the session and passed the retired-version, origin and ticket checks before this flow. The shared acceptance checks the carrier, takes the slots and accepts the handshake.
- **S3** A refusal is answered as an HTTP error. The anonymous eviction closes the evicted socket with code 1013 and its error code as the reason.
- **S4** The connection is kept in the host's list of sockets and the host forgets it when its life ends.
- **S5** The life runs in the background; a failure of it is logged with its code only.

<!-- src: packages/transport-http/src/registered-socket-endpoint.ts:8-14, packages/transport-http/src/registered-socket-endpoint.ts:23, packages/transport-http/src/registered-socket-endpoint.ts:25-28, packages/transport-http/src/registered-socket-endpoint.ts:30-37, packages/transport-http/src/dispatch-upgrade.ts:74-76 -->

## Settings and limits

The bounds are those of [Accept a live socket](accept-a-live-socket.md): `live.maxStreamsPerPrincipal`, `live.maxStreamsPerTenant`, `live.maxAnonymousStreamsPerTenant`, `live.maxStreams` and `live.maxDurationMs`.

<!-- src: packages/transport-http/src/accept-live-socket.ts:22-111 -->

## Where to go next

- [Serve a registered socket](serve-a-registered-socket.md): the accepted socket runs the handler.
- [Accept a live socket](accept-a-live-socket.md): the shared acceptance.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
