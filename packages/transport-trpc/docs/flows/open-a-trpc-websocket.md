# Open a tRPC WebSocket

<!-- page: template=flow-page/1 head=a1eff492 -->

A client opens a WebSocket on the tRPC path with the subprotocol `keelwerk.trpc.v1`; the mount reads its credentials and serves queries and subscriptions on it.

<!-- src: packages/transport-trpc/src/socket/trpc-ws-handler.ts:14-76 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

## Diagram

```mermaid
flowchart TD
  START(["A client upgrades a socket on the tRPC path"])
  S1{"Backend has websocket on?"}
  S2{"URL has connectionParams=1?"}
  S3[["Receive a socket message"]]
  S4{"Message holds valid connectionParams?"}
  S5{"Host opens the session?"}
  S6{"Version has a mount?"}
  S7["Hand the socket to tRPC"]
  E1(["E1: core.not_found 404"])
  E2(["E2: closed with error 4000"])
  E3(["E3: passed through"])
  E4(["E4: closed with error 1011"])
  E5(["E5: continues"])
  E6(["E6: peer left"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S5
  S3 -->|"socket closed first"| E6
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E5
  click S3 href "receive-a-socket-message.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E4 err
  class E3,E5,E6 neutral
  class S3 link
```

Links in the diagram: [Receive a socket message](receive-a-socket-message.md).

## Endings

| End | Result              | When                                                                                                                                 | The caller receives                                                                                                                                    | Proved by                                                                                                                                                                                                                                                                                                        |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found`    | The backend's `websocket` setting is `false`.                                                                                        | 404 before the handshake: "There is no such endpoint."                                                                                                 | [trpc-ws-gate.test.ts](../../test/trpc-ws-gate.test.ts): "a backend without websocket answers 404 before the handshake"                                                                                                                                                                                          |
| E2  | `closed with error` | The first message is no JSON object, names another method, holds no plain object as `data`, or holds a credential that is no string. | The socket closes 4000 `protocol_error`; nothing is opened.                                                                                            | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a first message that is no JSON closes 4000 protocol_error and opens nothing"                                                                                                                                                                      |
| E3  | `passed through`    | The host refuses to open the session of the credentials.                                                                             | The host's own close of the socket; the mount serves nothing.                                                                                          | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a refused open serves nothing"                                                                                                                                                                                                                     |
| E4  | `closed with error` | The session's API version has no mount, or the serving of the socket raises an error.                                                | The socket closes 1011 `internal_error`; the code of the error is logged, never the credentials.                                                       | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a session on a version without a mount closes 1011 and logs its code, never its credentials"                                                                                                                                                       |
| E5  | `continues`         | The session is open and tRPC's connection handler serves the socket.                                                                 | Each message of the client runs as a call: [Call a query or command](call-a-query-or-command.md) or [Stream a subscription](stream-a-subscription.md). | [socket-handler.test.ts](../../test/socket-handler.test.ts): "connectionParams are read once from the first message and only the four credentials reach the host"; [socket-handler.test.ts](../../test/socket-handler.test.ts): "without connectionParams the upgrade session opens at once with no credentials" |
| E6  | `peer left`         | The socket closes before its first message arrives, or an earlier ending already closed it.                                          | Nothing is sent; the session is never opened and no error is logged.                                                                                   | `packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:72`; `packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:103`; `packages/transport-trpc/src/socket/trpc-ws-handler.ts:43`                                                                                                                          |

<!-- src: packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:70-75, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:97-106, packages/transport-trpc/src/socket/trpc-ws-handler.ts:42-43, packages/transport-trpc/src/socket/trpc-ws-handler.ts:32-35, packages/transport-trpc/src/socket/trpc-ws-handler.ts:41-52, packages/transport-trpc/src/socket/trpc-ws-handler.ts:53-72, packages/transport-trpc/src/socket/trpc-connection-params-of.ts:15-35, packages/transport-trpc/test/trpc-ws-gate.test.ts:53, packages/transport-trpc/test/socket-handler.test.ts:70, packages/transport-trpc/test/socket-handler.test.ts:82, packages/transport-trpc/test/socket-handler.test.ts:261, packages/transport-trpc/test/socket-handler.test.ts:42, packages/transport-trpc/test/socket-handler.test.ts:35 -->

## Steps

- **S1** A backend without `websocket` answers the upgrade 404. The setting defaults to `false`.
- **S2** With `connectionParams=1` in the URL, the first message holds the credentials; without it the session of the upgrade, its cookie or header, is kept.
- **S3** The first message waits in a queue until the handler takes it. A socket that closes first ends the flow with no answer and no opened session (E6); a message over the bound ends it as the next page shows.
- **S4** The message is `{ "method": "connectionParams", "data": ... }`; `data` may be absent or `null`. Only `token`, `tenant`, `backend` and `apiVersion`, when strings, reach the host; other members are ignored.
- **S5** The host opens the session and applies its own protections: origin check, session check, subscription slots, maximum duration and ping.
- **S6** The router of the opened session's API version serves the socket, with at most 20 calls in one message.
- **S7** The credentials are read once and never kept. The body bound reads the opened session's scope.

<!-- src: packages/transport-trpc/src/socket/trpc-ws-handler.ts:32-72, packages/transport-trpc/src/socket/trpc-connection-params-of.ts:3-35, packages/transport-trpc/src/trpc-config-of.ts:25 -->

## Settings and limits

- `websocket`: setting, boolean, default `false`; whether the backend serves the socket.
- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; also the most bytes of one message.
- At most `20` calls in one message.
- The subprotocol is `keelwerk.trpc.v1`.

<!-- src: packages/transport-trpc/src/trpc-transport.ts:16-17, packages/transport-trpc/src/socket/trpc-ws-handler.ts:37, packages/transport-trpc/src/socket/trpc-ws-handler.ts:58, packages/transport-trpc/src/socket/trpc-subprotocol.ts:2 -->

## Where to go next

- [Receive a socket message](receive-a-socket-message.md): how a message is bounded and queued.
- [Call a query or command](call-a-query-or-command.md): a query that runs on the socket.
- [Stream a subscription](stream-a-subscription.md): a subscription that runs on the socket.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
