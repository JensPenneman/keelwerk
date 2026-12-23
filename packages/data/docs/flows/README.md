# Data flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/data](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it. The map shows the main flows; the table lists every flow.

## Map

```mermaid
flowchart LR
  F1[["Run a unit of work"]]
  F2[["Decode a cursor"]]
  F3[["Take jobs"]]
  F4[["Enqueue a job"]]
  F5[["Complete a job"]]
  F6[["Cancel jobs by key"]]
  F7[["Compile a row query"]]
  F8[["Provision a namespace"]]
  F9[["Apply a migration file"]]
  F10[["Apply pending migrations"]]
  F11[["Plan a track"]]
  F12[["Run a memory unit"]]
  F13[["Create a memory adapter"]]
  F14[["Poll the change feed"]]
  F15[["Wake a job reader"]]
  F16[["Replay a dead job"]]
  F4 --> F3
  F4 --> F5
  F4 --> F6
  F5 --> F3
  F6 --> F5
  F6 --> F4
  F7 --> F2
  F8 --> F9
  F9 --> F8
  F10 --> F9
  F11 --> F10
  F12 --> F13
  F12 --> F1
  F13 --> F12
  F15 --> F3
  F16 --> F3
  click F1 href "run-a-unit-of-work.md"
  click F2 href "decode-a-cursor.md"
  click F3 href "take-jobs.md"
  click F4 href "enqueue-a-job.md"
  click F5 href "complete-a-job.md"
  click F6 href "cancel-jobs-by-key.md"
  click F7 href "compile-a-row-query.md"
  click F8 href "provision-a-namespace.md"
  click F9 href "apply-a-migration-file.md"
  click F10 href "apply-pending-migrations.md"
  click F11 href "plan-a-track.md"
  click F12 href "run-a-memory-unit.md"
  click F13 href "create-a-memory-adapter.md"
  click F14 href "poll-the-change-feed.md"
  click F15 href "wake-a-job-reader.md"
  click F16 href "replay-a-dead-job.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15,F16 link
```

Links in the map: [Run a unit of work](run-a-unit-of-work.md), [Decode a cursor](decode-a-cursor.md), [Take jobs](take-jobs.md), [Enqueue a job](enqueue-a-job.md), [Complete a job](complete-a-job.md), [Cancel jobs by key](cancel-jobs-by-key.md), [Compile a row query](compile-a-row-query.md), [Provision a namespace](provision-a-namespace.md), [Apply a migration file](apply-a-migration-file.md), [Apply pending migrations](apply-pending-migrations.md), [Plan a track](plan-a-track.md), [Run a memory unit](run-a-memory-unit.md), [Create a memory adapter](create-a-memory-adapter.md), [Poll the change feed](poll-the-change-feed.md), [Wake a job reader](wake-a-job-reader.md), [Replay a dead job](replay-a-dead-job.md).

## Flows

<!-- table:flows package=data (written by pnpm docs:tables) -->

| Flow                                                                    | Starts when                              | Endings                     |
| ----------------------------------------------------------------------- | ---------------------------------------- | --------------------------- |
| [Run a unit of work](run-a-unit-of-work.md)                             | A caller runs `unit` on a PGlite adapter | 6: 1 ok, 1 refused, 4 other |
| [Decode a cursor](decode-a-cursor.md)                                   | A caller decodes a page cursor           | 7: 1 ok, 6 refused          |
| [Take jobs](take-jobs.md)                                               | A worker takes jobs from a queue         | 5: 3 ok, 2 refused          |
| [Enqueue a job](enqueue-a-job.md)                                       | A unit enqueues a job                    | 7: 2 ok, 4 refused, 1 other |
| [Apply the key of a job](apply-the-key-of-a-job.md)                     | An enqueue with a job key                | 4: 3 ok, 1 other            |
| [Resolve the group of a job](resolve-the-group-of-a-job.md)             | An enqueue names a job group             | 4: 2 ok, 2 refused          |
| [Provision a job group](provision-a-job-group.md)                       | A unit provisions a job group            | 4: 1 ok, 3 refused          |
| [Complete a job](complete-a-job.md)                                     | A worker completes a job attempt         | 4: 3 ok, 1 refused          |
| [Renew job leases](renew-job-leases.md)                                 | A worker renews job leases               | 3: 2 ok, 1 refused          |
| [Release jobs](release-jobs.md)                                         | A worker releases job attempts           | 4: 3 ok, 1 refused          |
| [Promote scheduled jobs](promote-scheduled-jobs.md)                     | A caller promotes due jobs               | 3: 2 ok, 1 refused          |
| [Cancel jobs by key](cancel-jobs-by-key.md)                             | A caller cancels jobs by key             | 3: 2 ok, 1 refused          |
| [Purge jobs of principals](purge-jobs-of-principals.md)                 | An erasure purges jobs of principals     | 3: 2 ok, 1 refused          |
| [Read the kept jobs of principals](read-the-kept-jobs-of-principals.md) | An erasure reads the jobs its purge kept | 1: 1 ok                     |
| [Purge job history](purge-job-history.md)                               | A retention pass purges job history      | 4: 1 ok, 3 refused          |
| [Count queued jobs](count-queued-jobs.md)                               | A caller counts queued jobs              | 2: 1 ok, 1 refused          |
| [Check a job key](check-a-job-key.md)                                   | A caller checks a job key                | 2: 2 ok                     |
| [Read queue stats](read-queue-stats.md)                                 | A caller reads queue stats               | 1: 1 ok                     |
| [Inspect jobs](inspect-jobs.md)                                         | A caller inspects jobs or lanes          | 5: 4 ok, 1 refused          |
| [Bury a job](bury-a-job.md)                                             | A unit buries a job                      | 6: 1 ok, 4 refused, 1 other |
| [Replay a dead job](replay-a-dead-job.md)                               | A unit replays a dead job                | 5: 4 ok, 1 refused          |
| [Discard a dead job](discard-a-dead-job.md)                             | A unit discards a dead job               | 4: 3 ok, 1 refused          |
| [Compile a row query](compile-a-row-query.md)                           | An adapter compiles a row query          | 8: 1 ok, 6 refused, 1 other |
| [Read a row page](read-a-row-page.md)                                   | An adapter reads the raw rows            | 2: 1 ok, 1 refused          |
| [Apply a migration file](apply-a-migration-file.md)                     | A planner applies a migration file       | 7: 3 refused, 4 other       |
| [Provision a namespace](provision-a-namespace.md)                       | A caller provisions a namespace          | 3: 3 other                  |
| [Apply framework steps](apply-framework-steps.md)                       | A provision applies the framework track  | 4: 1 ok, 2 refused, 1 other |
| [Introspect a catalogue](introspect-a-catalogue.md)                     | A caller introspects a database          | 4: 2 ok, 2 other            |
| [Compare a catalogue](compare-a-catalogue.md)                           | A check compares a catalogue             | 1: 1 ok                     |
| [Load migrations](load-migrations.md)                                   | A tool loads module migrations           | 5: 2 ok, 2 refused, 1 other |
| [Order tracks](order-tracks.md)                                         | A tool orders tracks                     | 3: 1 ok, 2 other            |
| [Diff two snapshots](diff-two-snapshots.md)                             | A planner diffs two snapshots            | 2: 1 ok, 1 refused          |
| [Plan a track](plan-a-track.md)                                         | A planner plans a track                  | 3: 2 ok, 1 other            |
| [Apply pending migrations](apply-pending-migrations.md)                 | A tool applies pending migrations        | 4: 1 ok, 2 refused, 1 other |
| [Check migration history](check-migration-history.md)                   | A planner checks the history             | 2: 2 ok                     |
| [Create a memory adapter](create-a-memory-adapter.md)                   | A deployment creates a memory adapter    | 2: 1 ok, 1 refused          |
| [Run a memory unit](run-a-memory-unit.md)                               | A caller runs a memory unit              | 5: 1 ok, 2 refused, 2 other |
| [Take the next serial](take-the-next-serial.md)                         | A unit takes serial values               | 5: 1 ok, 4 refused          |
| [Append stream records](append-stream-records.md)                       | A unit appends stream records            | 4: 1 ok, 3 refused          |
| [Wake from the memory feed](wake-from-the-memory-feed.md)               | A reader reads the memory feed           | 1: 1 other                  |
| [Poll the change feed](poll-the-change-feed.md)                         | A reader waits for change wakes          | 1: 1 other                  |
| [Poll the job wakes](poll-the-job-wakes.md)                             | A worker polls for job wakes             | 1: 1 other                  |
| [Wake a job reader](wake-a-job-reader.md)                               | A job reader listens for wakes           | 1: 1 other                  |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

None.
