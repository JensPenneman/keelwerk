# Enqueue reaction jobs

<!-- page: template=flow-page/1 head=a1eff492 -->

The reaction dispatcher takes one batch of events of a scope and queues one keyed job for each async reaction that listens to an event.

<!-- src: packages/events/src/dispatcher/reaction-dispatcher.ts:53-97, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:75-150 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md), [Start the consumers worker](start-the-consumers-worker.md).

## Diagram

```mermaid
flowchart TD
  START(["The runner hands a batch to core.reactions"])
  S1["Derive the job key secret"]
  S2{"Registry known for the namespace?"}
  S3{"Reactions lane above 90 percent of queued?"}
  S4{"Registry holds an async reaction?"}
  S5{"Another event and reaction to visit?"}
  S6{"Job depth within maxDepth?"}
  S7["Warn and count depth_bound"]
  S8["Compute the key and enqueue the job"]
  E1(["E1: core.internal"])
  E2(["E2: core.queue_full"])
  E3(["E3: nothing to do"])
  E4(["E4: done"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| S7
  S6 -->|"yes"| S8
  S7 --> S5
  S8 --> S5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2 err
  class E3 neutral
```

## Endings

| End | Result            | When                                                                      | The caller receives                                                                                                           | Proved by                                                                                                                                                          |
| --- | ----------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.internal`   | The dispatcher has no registry for the namespace of the batch's unit.     | No HTTP answer. The error "the dispatcher has no registry for the namespace ..." goes to the runner, which retries the batch. | `packages/events/src/dispatcher/reaction-dispatcher.ts:71-75`                                                                                                      |
| E2  | `core.queue_full` | The scope's `reactions` lane holds more than 90 percent of `queued` jobs. | No HTTP answer. The batch rolls back; the runner holds this scope for `holdMs` and no other scope waits.                      | [pause-scope-at-cap.test.ts](../../test/dispatcher/pause-scope-at-cap.test.ts): "more than the line holds the scope: rate_limited, core.queue_full, retryAfter"    |
| E3  | `nothing to do`   | The registry holds no async reaction.                                     | No HTTP answer. No job is queued; the checkpoint advances.                                                                    | [enqueue-reaction-jobs.test.ts](../../test/dispatcher/enqueue-reaction-jobs.test.ts): "no async reaction, no job"                                                  |
| E4  | `done`            | Every event of the batch is visited.                                      | No HTTP answer. The jobs and the checkpoint commit in the batch's unit.                                                       | [enqueue-reaction-jobs.test.ts](../../test/dispatcher/enqueue-reaction-jobs.test.ts): "one job per matching async reaction per event, none for an inline reaction" |

<!-- src: packages/events/src/dispatcher/reaction-dispatcher.ts:71-75, packages/events/src/consumers/answer-failed-batch.ts:31-35, packages/events/src/dispatcher/pause-scope-at-cap.ts:16-26, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:77-78, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:81-149, packages/events/test/dispatcher/pause-scope-at-cap.test.ts:45, packages/events/test/dispatcher/enqueue-reaction-jobs.test.ts:139, packages/events/test/dispatcher/enqueue-reaction-jobs.test.ts:79 -->

## Steps

- **S1** Before the batch's unit opens, the dispatcher asks the quota cache for fresh limits and derives the scope's job key secret.
- **S2** One registry is kept for each namespace the process serves.
- **S3** The lane counts jobs that are available, scheduled or waiting. The batch's own jobs are not weighed, so one batch can pass the cap by its own jobs.
- **S4** Reactions are taken in module order. Only async reactions count.
- **S5** Transient records and events of a process's own stream are skipped. An event of the deployment scope gets no job.
- **S6** A job is one level deeper than its event. A deeper job than `maxDepth` is queued for no reaction; it is kept as a dead letter.
- **S7** One warning names the reaction, the chain's start, the event and the depth. The count `depth_bound` rises once per refused reaction, and the job is buried with `core.depth_bound`, its lineage kept. The checkpoint still advances.
- **S8** A key that throws, is empty or is not text gives that reaction's job alone a failure when it runs. Other reactions' jobs are not held back.

<!-- src: packages/events/src/dispatcher/reaction-dispatcher.ts:64-69, packages/events/src/dispatcher/reaction-dispatcher.ts:54-56, packages/events/src/dispatcher/pause-scope-at-cap.ts:4-15, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:77, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:82-89, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:91-103, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:106-145 -->

## Settings and limits

- `queued`: setting, integer `1` to `2386092940`, default `10000`; the cap whose 90 percent holds a scope.
- `holdMs`: setting, integer at least `1`, default `1000`; how long a held scope waits.
- `maxDepth`: setting, integer `1` to `2147483646`, default `64`; the deepest chain of reaction jobs.

<!-- src: packages/events/src/dispatcher/reaction-dispatcher.ts:9-15, packages/events/src/dispatcher/reaction-dispatcher.ts:50-52 -->

## Where to go next

- [Start the consumers worker](start-the-consumers-worker.md): starts the dispatcher as a consumer.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
