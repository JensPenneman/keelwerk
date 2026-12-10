# HTTP transport flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/transport-http](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Handle a request at the host"]]
  F2[["Answer a readiness probe"]]
  F3[["Check the origin of a request"]]
  F4[["Read a request body within its limits"]]
  F5[["Add a mount"]]
  F6[["Hold a stream slot for a route"]]
  F7[["End a stream the host serves"]]
  F8[["Accept a live socket"]]
  F9[["Serve a live socket"]]
  F10[["Start the host"]]
  F11[["Stop the host"]]
  F12[["Register an upgrade"]]
  F13[["Accept a registered socket"]]
  F14[["Serve a registered socket"]]
  F15[["Open a subscription stream"]]
  F16[["Serve a subscription stream"]]
  X1[["Route the request"]]
  X2[["Upgrade to a WebSocket"]]
  F1 --> F2
  F1 --> X1
  F1 --> F11
  X1 --> F3
  X1 --> F4
  F5 --> X1
  X1 --> F6
  F6 --> F7
  F11 --> F7
  X2 --> F8
  F8 --> F9
  F9 --> F11
  F10 --> F11
  F10 --> F1
  F12 --> X2
  X2 --> F13
  F13 --> F14
  F14 --> F11
  X1 --> F15
  F15 --> F16
  F16 --> F11
  click F1 href "handle-a-request-at-the-host.md"
  click F2 href "answer-a-readiness-probe.md"
  click F3 href "check-the-origin-of-a-request.md"
  click F4 href "read-a-request-body-within-its-limits.md"
  click F5 href "add-a-mount.md"
  click F6 href "hold-a-stream-slot-for-a-route.md"
  click F7 href "end-a-stream-the-host-serves.md"
  click F8 href "accept-a-live-socket.md"
  click F9 href "serve-a-live-socket.md"
  click F10 href "start-the-host.md"
  click F11 href "stop-the-host.md"
  click F12 href "register-an-upgrade.md"
  click F13 href "accept-a-registered-socket.md"
  click F14 href "serve-a-registered-socket.md"
  click F15 href "open-a-subscription-stream.md"
  click F16 href "serve-a-subscription-stream.md"
  click X1 href "../../../../docs/concepts/route-the-request.md"
  click X2 href "../../../../docs/concepts/upgrade-to-a-websocket.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15,F16 link
  class X1,X2 outside
```

Links in the map: [Handle a request at the host](handle-a-request-at-the-host.md), [Answer a readiness probe](answer-a-readiness-probe.md), [Check the origin of a request](check-the-origin-of-a-request.md), [Read a request body within its limits](read-a-request-body-within-its-limits.md), [Add a mount](add-a-mount.md), [Hold a stream slot for a route](hold-a-stream-slot-for-a-route.md), [End a stream the host serves](end-a-stream-the-host-serves.md), [Accept a live socket](accept-a-live-socket.md), [Serve a live socket](serve-a-live-socket.md), [Start the host](start-the-host.md), [Stop the host](stop-the-host.md), [Register an upgrade](register-an-upgrade.md), [Accept a registered socket](accept-a-registered-socket.md), [Serve a registered socket](serve-a-registered-socket.md), [Open a subscription stream](open-a-subscription-stream.md), [Serve a subscription stream](serve-a-subscription-stream.md), [Route the request](../../../../docs/concepts/route-the-request.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

## Flows

<!-- table:flows package=transport-http (written by pnpm docs:tables) -->

| Flow                                                                                | Starts when                                   | Endings                     |
| ----------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------- |
| [Handle a request at the host](handle-a-request-at-the-host.md)                     | A client sends a request                      | 5: 1 ok, 2 refused, 2 other |
| [Answer a readiness probe](answer-a-readiness-probe.md)                             | A client asks GET /_keelwerk/ready            | 2: 1 ok, 1 refused          |
| [Check the origin of a request](check-the-origin-of-a-request.md)                   | A request reaches the origin check            | 5: 2 refused, 3 other       |
| [Read a request body within its limits](read-a-request-body-within-its-limits.md)   | A request with a body is read                 | 6: 2 ok, 4 refused          |
| [Add a mount](add-a-mount.md)                                                       | A transport calls host.route                  | 4: 1 ok, 3 refused          |
| [Hold a stream slot for a route](hold-a-stream-slot-for-a-route.md)                 | A route counted as a stream is served         | 7: 4 ok, 2 refused, 1 other |
| [End a stream the host serves](end-a-stream-the-host-serves.md)                     | The host holds a wrapped stream body          | 8: 2 ok, 1 refused, 5 other |
| [Accept a live socket](accept-a-live-socket.md)                                     | A client upgrades to keelwerk.live.v1         | 5: 1 ok, 4 refused          |
| [Serve a live socket](serve-a-live-socket.md)                                       | A live socket is accepted                     | 8: 1 ok, 2 refused, 5 other |
| [Start the host](start-the-host.md)                                                 | The runtime starts the host                   | 4: 2 ok, 2 other            |
| [Stop the host](stop-the-host.md)                                                   | The runtime stops the host                    | 2: 2 ok                     |
| [Register an upgrade](register-an-upgrade.md)                                       | A transport calls host.upgrade                | 6: 1 ok, 5 other            |
| [Accept a registered socket](accept-a-registered-socket.md)                         | A client upgrades to a registered subprotocol | 3: 1 ok, 2 other            |
| [Serve a registered socket](serve-a-registered-socket.md)                           | A registered socket is accepted               | 5: 1 refused, 4 other       |
| [Open a session on a registered socket](open-a-session-on-a-registered-socket.md)   | A handler calls open with credentials         | 4: 1 ok, 1 refused, 2 other |
| [Take a slot on a registered socket](take-a-slot-on-a-registered-socket.md)         | A handler asks for a slot                     | 6: 2 ok, 4 refused          |
| [Open a subscription stream](open-a-subscription-stream.md)                         | A client calls subscribe                      | 8: 1 ok, 7 refused          |
| [Serve a subscription stream](serve-a-subscription-stream.md)                       | A subscription stream opens                   | 7: 2 refused, 5 other       |
| [Run a server-sent event connection](run-a-server-sent-event-connection.md)         | The carrier uses the connection               | 6: 2 ok, 1 refused, 3 other |
| [Check the host options](check-the-host-options.md)                                 | A deployment calls httpHost                   | 6: 1 ok, 5 other            |
| [Name the client address of fetch](name-the-client-address-of-fetch.md)             | A caller calls host.fetch                     | 3: 2 ok, 1 other            |
| [Read the client address behind a proxy](read-the-client-address-behind-a-proxy.md) | A request arrives on a socket                 | 5: 5 ok                     |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Route the request](../../../../docs/concepts/route-the-request.md), Core
- [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md), Core

Flows of other packages that this package hands over to:

- [Route the request](../../../../docs/concepts/route-the-request.md), Core
