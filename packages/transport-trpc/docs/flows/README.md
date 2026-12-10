# tRPC transport flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/transport-trpc](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Answer a tRPC request"]]
  F2[["Gate a tRPC request"]]
  F3[["Call a query or command"]]
  F4[["Check the command id of a command"]]
  F5[["Stream a subscription"]]
  F6[["Open a tRPC WebSocket"]]
  F7[["Receive a socket message"]]
  F8[["Admit a socket call"]]
  F9[["Check a surface for tRPC"]]
  X1[["Route the request"]]
  X2[["Life of an action call"]]
  X3[["Upgrade to a WebSocket"]]
  X1 --> F1
  X3 --> F6
  F1 --> F2
  F1 --> F3
  F1 --> F5
  F3 --> F4
  F3 --> F8
  F3 --> X2
  F5 --> F8
  F5 --> X2
  F6 --> F3
  F6 --> F5
  F6 --> F7
  click F1 href "answer-a-trpc-request.md"
  click F2 href "gate-a-trpc-request.md"
  click F3 href "call-a-query-or-command.md"
  click F4 href "check-the-command-id-of-a-command.md"
  click F5 href "stream-a-subscription.md"
  click F6 href "open-a-trpc-websocket.md"
  click F7 href "receive-a-socket-message.md"
  click F8 href "admit-a-socket-call.md"
  click F9 href "check-a-surface-for-trpc.md"
  click X1 href "../../../../docs/concepts/route-the-request.md"
  click X2 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X3 href "../../../../docs/concepts/upgrade-to-a-websocket.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9 link
  class X1,X2,X3 outside
```

Links in the map: [Answer a tRPC request](answer-a-trpc-request.md), [Gate a tRPC request](gate-a-trpc-request.md), [Call a query or command](call-a-query-or-command.md), [Check the command id of a command](check-the-command-id-of-a-command.md), [Stream a subscription](stream-a-subscription.md), [Open a tRPC WebSocket](open-a-trpc-websocket.md), [Receive a socket message](receive-a-socket-message.md), [Admit a socket call](admit-a-socket-call.md), [Check a surface for tRPC](check-a-surface-for-trpc.md), [Route the request](../../../../docs/concepts/route-the-request.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:81-181, packages/transport-trpc/src/router/invoke-procedure.ts:123-138, packages/transport-trpc/src/router/subscribe-procedure.ts:62-104, packages/transport-trpc/src/socket/trpc-ws-handler.ts:30-76 -->

## Flows

<!-- table:flows package=transport-trpc (written by pnpm docs:tables) -->

| Flow                                                                      | Starts when                                 | Endings                     |
| ------------------------------------------------------------------------- | ------------------------------------------- | --------------------------- |
| [Answer a tRPC request](answer-a-trpc-request.md)                         | The host routes a request to the tRPC mount | 4: 2 ok, 2 other            |
| [Gate a tRPC request](gate-a-trpc-request.md)                             | A request reaches the tRPC route            | 8: 6 refused, 2 other       |
| [Call a query or command](call-a-query-or-command.md)                     | A procedure of a query or command runs      | 7: 2 ok, 2 refused, 3 other |
| [Check the command id of a command](check-the-command-id-of-a-command.md) | A command procedure reads its command id    | 3: 2 refused, 1 other       |
| [Stream a subscription](stream-a-subscription.md)                         | A procedure of a subscription runs          | 5: 1 ok, 1 refused, 3 other |
| [Open a tRPC WebSocket](open-a-trpc-websocket.md)                         | A client upgrades a socket on the tRPC path | 6: 1 refused, 5 other       |
| [Receive a socket message](receive-a-socket-message.md)                   | A text message reaches the socket           | 3: 2 refused, 1 other       |
| [Admit a socket call](admit-a-socket-call.md)                             | A call runs on a tRPC socket                | 5: 4 refused, 1 other       |
| [Check a surface for tRPC](check-a-surface-for-trpc.md)                   | A surface is checked for tRPC               | 5: 1 ok, 4 other            |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Route the request](../../../../docs/concepts/route-the-request.md), Core
- [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md), Core

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
