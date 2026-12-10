# oRPC transport flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/transport-orpc](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Answer an oRPC request"]]
  F2[["Call a query or command"]]
  F3[["Check the command id of a command"]]
  F4[["Open a subscription"]]
  F5[["Map an error to the wire"]]
  F6[["Mount the oRPC transport"]]
  X1[["Route the request"]]
  X2[["Life of an action call"]]
  F6 --> F1
  X1 --> F1
  F1 --> F2
  F1 --> F4
  F1 --> F5
  F2 --> F3
  F2 --> F5
  F2 --> X2
  F4 --> F5
  F4 --> X2
  click F1 href "answer-an-orpc-request.md"
  click F2 href "call-a-query-or-command.md"
  click F3 href "check-the-command-id-of-a-command.md"
  click F4 href "open-a-subscription.md"
  click F5 href "map-an-error-to-the-wire.md"
  click F6 href "mount-the-orpc-transport.md"
  click X1 href "../../../../docs/concepts/route-the-request.md"
  click X2 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6 link
  class X1,X2 outside
```

Links in the map: [Answer an oRPC request](answer-an-orpc-request.md), [Call a query or command](call-a-query-or-command.md), [Check the command id of a command](check-the-command-id-of-a-command.md), [Open a subscription](open-a-subscription.md), [Map an error to the wire](map-an-error-to-the-wire.md), [Mount the oRPC transport](mount-the-orpc-transport.md), [Route the request](../../../../docs/concepts/route-the-request.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Flows

<!-- table:flows package=transport-orpc (written by pnpm docs:tables) -->

| Flow                                                                      | Starts when                                 | Endings                     |
| ------------------------------------------------------------------------- | ------------------------------------------- | --------------------------- |
| [Answer an oRPC request](answer-an-orpc-request.md)                       | The host routes a request to the oRPC mount | 8: 3 ok, 4 refused, 1 other |
| [Call a query or command](call-a-query-or-command.md)                     | A procedure of a query or command runs      | 7: 2 ok, 3 refused, 2 other |
| [Check the command id of a command](check-the-command-id-of-a-command.md) | A command procedure reads its command id    | 3: 2 refused, 1 other       |
| [Open a subscription](open-a-subscription.md)                             | A procedure of a subscription runs          | 7: 2 ok, 2 refused, 3 other |
| [Map an error to the wire](map-an-error-to-the-wire.md)                   | An error leaves a procedure or oRPC         | 6: 5 refused, 1 other       |
| [Mount the oRPC transport](mount-the-orpc-transport.md)                   | The host mounts the transport at start      | 5: 5 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Route the request](../../../../docs/concepts/route-the-request.md), Core

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
