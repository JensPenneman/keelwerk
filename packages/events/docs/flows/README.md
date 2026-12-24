# Events flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/events](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Start the consumers worker"]]
  F2[["Unpark a parked stream"]]
  F3[["Enqueue reaction jobs"]]
  F4[["Finish an erasure record"]]
  F5[["Erase one subject"]]
  F6[["Run a retention pass"]]
  F7[["Retain one scope"]]
  F1 --> F3
  F4 --> F5
  F6 --> F7
  click F1 href "start-the-consumers-worker.md"
  click F2 href "unpark-a-parked-stream.md"
  click F3 href "enqueue-reaction-jobs.md"
  click F4 href "finish-an-erasure-record.md"
  click F5 href "erase-one-subject.md"
  click F6 href "run-a-retention-pass.md"
  click F7 href "retain-one-scope.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class F1,F2,F3,F4,F5,F6,F7 link
```

Links in the map: [Start the consumers worker](start-the-consumers-worker.md), [Unpark a parked stream](unpark-a-parked-stream.md), [Enqueue reaction jobs](enqueue-reaction-jobs.md), [Finish an erasure record](finish-an-erasure-record.md), [Erase one subject](erase-one-subject.md), [Run a retention pass](run-a-retention-pass.md), [Retain one scope](retain-one-scope.md).

## Flows

<!-- table:flows package=events (written by pnpm docs:tables) -->

| Flow                                                        | Starts when                                                   | Endings                     |
| ----------------------------------------------------------- | ------------------------------------------------------------- | --------------------------- |
| [Start the consumers worker](start-the-consumers-worker.md) | The runtime starts the consumers worker                       | 3: 1 ok, 2 refused          |
| [Unpark a parked stream](unpark-a-parked-stream.md)         | A caller unparks a parked stream                              | 7: 2 ok, 4 refused, 1 other |
| [Enqueue reaction jobs](enqueue-reaction-jobs.md)           | The consumers runner hands a batch to the reaction dispatcher | 4: 2 refused, 2 other       |
| [Finish an erasure record](finish-an-erasure-record.md)     | The erasure worker takes an erasure record                    | 7: 7 other                  |
| [Erase one subject](erase-one-subject.md)                   | The erasure worker runs the steps of a record                 | 5: 2 refused, 3 other       |
| [Run a retention pass](run-a-retention-pass.md)             | A scheduled pass or `pass()` starts                           | 4: 4 other                  |
| [Retain one scope](retain-one-scope.md)                     | A retention pass retains one scope                            | 4: 4 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Unpark a stream](../../../../docs/concepts/unpark-a-stream.md), Core

Flows of other packages that this package hands over to:

None.
