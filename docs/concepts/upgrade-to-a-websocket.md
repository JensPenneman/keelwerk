# Upgrade to a WebSocket

<!-- page: template=flow-page/1 head=a1eff492 -->

An upgrade request that offers a served subprotocol becomes a WebSocket connection; other upgrade requests are refused.

<!-- src: packages/transport-http/src/serve-request.ts:318-320, packages/transport-http/src/dispatch-upgrade.ts:29-90 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Route the request](route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["An upgrade passes the origin check"])
  S1{"A GET that asks for websocket?"}
  S2{"Subprotocol header well formed?"}
  S3{"A served path and offered protocol match?"}
  S4{"Path is known?"}
  S5{"App has a live carrier?"}
  S6{"Handshake accepted?"}
  E1(["E1: core.unsupported 422"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.not_found 404"])
  E6(["E6: core.malformed_request 400"])
  E7(["E7: upgraded 101"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unsupported` | The request is not a `GET`, or its `Upgrade` header does not ask for `websocket`. | 422 with the message "This endpoint upgrades to a WebSocket only." | [upgrade-table.test.ts](../../packages/transport-http/test/upgrade-table.test.ts): "a POST upgrade is 422 core.unsupported before accept" |
| E2 | `core.malformed_request` | `Sec-WebSocket-Protocol` offers more than 16 names, a name outside the token grammar or a name twice. | 400 with an issue at `sec-websocket-protocol`: "Too many subprotocols offered.", "A subprotocol is not a valid token." or "A subprotocol is offered twice." | none |
| E3 | `core.unsupported` | The path is a known socket path, but no offered protocol matches it. | 422 with the message "Offer a subprotocol this endpoint serves." | [upgrade-table.test.ts](../../packages/transport-http/test/upgrade-table.test.ts): "an upgrade to a path with no entry is 404 and with no offered protocol core.unsupported, before accept" |
| E4 | `core.not_found` | The path is no socket path of the host or of the session's app. | 404 with the message "There is no such endpoint." | [upgrade-table.test.ts](../../packages/transport-http/test/upgrade-table.test.ts): "an upgrade to a path with no entry is 404 and with no offered protocol core.unsupported, before accept" |
| E5 | `core.not_found` | The session's app has no live carrier for WebSockets. | 404 with the message "There is no such endpoint." | none |
| E6 | `core.malformed_request` | The server refuses the WebSocket handshake. | 400 with the message "The WebSocket handshake was refused." | none |
| E7 | `upgraded` | The socket is accepted. | 101 Switching Protocols; the connection carries the protocol. | [live-socket-subprotocols.test.ts](../../packages/transport-http/test/live-socket-subprotocols.test.ts): "a well-formed list that holds the protocol among others opens the socket" |

<!-- src: packages/transport-http/src/dispatch-upgrade.ts:37-44, packages/transport-http/src/dispatch-upgrade.ts:12-20, packages/transport-http/src/dispatch-upgrade.ts:45-52, packages/transport-http/src/dispatch-upgrade.ts:78-85, packages/transport-http/src/accept-live-socket.ts:29-36, packages/transport-http/src/accept-live-socket.ts:83-90, packages/transport-http/src/dispatch-upgrade.ts:88-90, packages/transport-http/test/live-socket-subprotocols.test.ts:31, packages/transport-http/test/upgrade-table.test.ts:44, packages/transport-http/test/upgrade-table.test.ts:70 -->

## Steps

- **S1** The request must be a `GET` with `websocket` among its `Upgrade` tokens.
- **S2** The offered subprotocols are read: at most 16 names, each a token, none twice.
- **S3** A fixed-path entry whose protocol is offered wins, then a registration of the session's app for the path and an offered protocol.
- **S4** A known path with no offered protocol is `core.unsupported`; any other path is `core.not_found`.
- **S5** The socket endpoint needs the app's live carrier before it accepts the socket.
- **S6** The endpoint takes a stream slot, which keeps its own refusal, then accepts the handshake. An accepted upgrade has the result `upgraded`: the host answers 101.

<!-- src: packages/transport-http/src/dispatch-upgrade.ts:37-90, packages/transport-http/src/accept-live-socket.ts:29-58, packages/transport-http/src/accept-live-socket.ts:83-90 -->

## Settings and limits

- At most `16` subprotocol names in one upgrade; a fixed value.

<!-- src: packages/transport-http/src/dispatch-upgrade.ts:8 -->

## Where to go next

- [Route the request](route-the-request.md): the page that sends an upgrade request here.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
