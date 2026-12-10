# Live flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/live](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Issue a ticket"]]
  F2[["Redeem a ticket"]]
  F3[["Subscribe to an entity"]]
  F4[["Deliver changes to an entity subscription"]]
  F5[["Subscribe to pokes"]]
  F6[["Deliver pokes"]]
  F7[["Serve a stream over server-sent events"]]
  F8[["Serve a stream over a WebSocket"]]
  F9[["Close the live hub"]]
  X1[["Life of an action call"]]
  X2[["Resolve the principal of an app call"]]
  X1 --> F1
  X2 --> F2
  F1 --> F2
  F3 --> F4
  F5 --> F6
  F4 --> F7
  F4 --> F8
  F6 --> F7
  F6 --> F8
  F9 --> F4
  F9 --> F6
  click F1 href "issue-a-ticket.md"
  click F2 href "redeem-a-ticket.md"
  click F3 href "subscribe-to-an-entity.md"
  click F4 href "deliver-changes-to-an-entity-subscription.md"
  click F5 href "subscribe-to-pokes.md"
  click F6 href "deliver-pokes.md"
  click F7 href "serve-over-sse.md"
  click F8 href "serve-over-websocket.md"
  click F9 href "close-the-live-hub.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X2 href "../../../../docs/concepts/resolve-the-principal-of-an-app-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9 link
  class X1,X2 outside
```

Links in the map: [Issue a ticket](issue-a-ticket.md), [Redeem a ticket](redeem-a-ticket.md), [Subscribe to an entity](subscribe-to-an-entity.md), [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md), [Subscribe to pokes](subscribe-to-pokes.md), [Deliver pokes](deliver-pokes.md), [Serve a stream over server-sent events](serve-over-sse.md), [Serve a stream over a WebSocket](serve-over-websocket.md), [Close the live hub](close-the-live-hub.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md).

<!-- src: packages/live/src/tickets/issue-ticket.ts:12-18, packages/live/src/tickets/ticket-resolver-fill.ts:24-30, packages/live/src/tickets/ticket-resolver-fill.ts:62 -->

## Flows

<!-- table:flows package=live (written by pnpm docs:tables) -->

| Flow                                                                                      | Starts when                                    | Endings                     |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------- |
| [Issue a ticket](issue-a-ticket.md)                                                       | A signed-in person calls `live.ticket`         | 5: 1 ok, 3 refused, 1 other |
| [Redeem a ticket](redeem-a-ticket.md)                                                     | A carrier presents a stream ticket             | 6: 4 refused, 2 other       |
| [Subscribe to an entity](subscribe-to-an-entity.md)                                       | A subscriber reads `hub.entity`                | 8: 2 refused, 6 other       |
| [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md) | A reader hands a batch to a live entity stream | 7: 7 other                  |
| [Subscribe to pokes](subscribe-to-pokes.md)                                               | A subscriber reads `hub.pokes`                 | 7: 2 refused, 5 other       |
| [Deliver pokes](deliver-pokes.md)                                                         | A reader hands a batch to a live pokes stream  | 7: 7 other                  |
| [Serve a stream over server-sent events](serve-over-sse.md)                               | A host serves a live stream over SSE           | 8: 1 refused, 7 other       |
| [Serve a stream over a WebSocket](serve-over-websocket.md)                                | A host serves a live stream over a socket      | 8: 1 refused, 7 other       |
| [Close the live hub](close-the-live-hub.md)                                               | The runtime closes the live hub                | 3: 3 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), Core

Flows of other packages that this package hands over to:

None.
