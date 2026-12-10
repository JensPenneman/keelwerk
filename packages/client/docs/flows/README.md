# Client flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/client](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Create a client"]]
  F2[["Call an action"]]
  F3[["Send a call and read its answer"]]
  F4[["Wait for the effects of a command"]]
  F5[["Load the surface"]]
  F6[["Wait for effects by id"]]
  F7[["Subscribe to a stream"]]
  F8[["Subscribe over server-sent events"]]
  F9[["Read server-sent events"]]
  F10[["Subscribe over a WebSocket"]]
  X1[["Life of an action call"]]
  F1 --> F2
  F2 --> F3
  F2 --> F4
  F3 --> F5
  F3 --> X1
  F4 --> F7
  F6 --> F7
  F7 --> F5
  F7 --> F8
  F7 --> F10
  F8 --> F9
  click F1 href "create-a-client.md"
  click F2 href "call-an-action.md"
  click F3 href "send-a-call-and-read-its-answer.md"
  click F4 href "wait-for-the-effects-of-a-command.md"
  click F5 href "load-the-surface.md"
  click F6 href "wait-for-effects-by-id.md"
  click F7 href "subscribe-to-a-stream.md"
  click F8 href "subscribe-over-server-sent-events.md"
  click F9 href "read-server-sent-events.md"
  click F10 href "subscribe-over-a-websocket.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10 link
  class X1 outside
```

Links in the map: [Create a client](create-a-client.md), [Call an action](call-an-action.md), [Send a call and read its answer](send-a-call-and-read-its-answer.md), [Wait for the effects of a command](wait-for-the-effects-of-a-command.md), [Load the surface](load-the-surface.md), [Wait for effects by id](wait-for-effects-by-id.md), [Subscribe to a stream](subscribe-to-a-stream.md), [Subscribe over server-sent events](subscribe-over-server-sent-events.md), [Read server-sent events](read-server-sent-events.md), [Subscribe over a WebSocket](subscribe-over-a-websocket.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Flows

<!-- table:flows package=client (written by pnpm docs:tables) -->

| Flow                                                                      | Starts when                                           | Endings                     |
| ------------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------- |
| [Create a client](create-a-client.md)                                     | A caller calls `createRemoteClient`                   | 5: 1 ok, 4 other            |
| [Call an action](call-an-action.md)                                       | A caller calls `invoke` or `attempt`                  | 1: 1 ok                     |
| [Send a call and read its answer](send-a-call-and-read-its-answer.md)     | A caller calls an action                              | 7: 6 refused, 1 other       |
| [Wait for the effects of a command](wait-for-the-effects-of-a-command.md) | A call asks to wait for its command's effects         | 4: 1 ok, 2 refused, 1 other |
| [Load the surface](load-the-surface.md)                                   | A caller calls `surface`, or a call needs the surface | 4: 1 ok, 3 refused          |
| [Wait for effects by id](wait-for-effects-by-id.md)                       | A caller calls `waitForEffects`                       | 5: 2 ok, 1 refused, 2 other |
| [Subscribe to a stream](subscribe-to-a-stream.md)                         | A caller starts iterating `subscribe`                 | 7: 6 refused, 1 other       |
| [Subscribe over server-sent events](subscribe-over-server-sent-events.md) | A subscription opens a connection                     | 6: 5 refused, 1 other       |
| [Read server-sent events](read-server-sent-events.md)                     | An event stream is open                               | 5: 3 refused, 2 other       |
| [Subscribe over a WebSocket](subscribe-over-a-websocket.md)               | A subscription opens a socket                         | 4: 2 refused, 2 other       |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
