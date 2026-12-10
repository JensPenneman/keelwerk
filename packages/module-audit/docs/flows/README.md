# Audit module flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/module-audit](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Record an event"]]
  F2[["Read audit entries"]]
  F3[["Refuse a write to an entry"]]
  X1[["Life of an action call"]]
  X1 --> F2
  X1 --> F3
  click F1 href "record-an-event.md"
  click F2 href "read-audit-entries.md"
  click F3 href "refuse-a-write-to-an-entry.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3 link
  class X1 outside
```

Links in the map: [Record an event](record-an-event.md), [Read audit entries](read-audit-entries.md), [Refuse a write to an entry](refuse-a-write-to-an-entry.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Flows

<!-- table:flows package=module-audit (written by pnpm docs:tables) -->

| Flow                                                        | Starts when                                                   | Endings                     |
| ----------------------------------------------------------- | ------------------------------------------------------------- | --------------------------- |
| [Record an event](record-an-event.md)                       | An event is committed in a tenant                             | 6: 3 ok, 3 other            |
| [Read audit entries](read-audit-entries.md)                 | A caller calls audit.entry.query or audit.entry.get           | 4: 1 ok, 2 refused, 1 other |
| [Refuse a write to an entry](refuse-a-write-to-an-entry.md) | A caller calls audit.entry.create, update, archive or restore | 2: 1 refused, 1 other       |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core

Flows of other packages that this package hands over to:

None.
