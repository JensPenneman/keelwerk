# Start the consumers worker

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime starts a consumers worker: it checks the consumers it was given and starts one runner for each consumer and namespace.

<!-- src: packages/events/src/consumers/consumers.ts:175-222 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime starts the consumers worker"])
  S1["Build the specs of the consumers"]
  S2{"Every spec passes the checks?"}
  S3{"Dispatcher present or not claimed?"}
  S4["Create one runner per spec and namespace"]
  S5{"Signal already aborted?"}
  S6["Halt before any batch starts"]
  S7["Follow the change feed, trigger the runners, start the timer"]
  E1(["E1: ok"])
  E2(["E2: core.validation"])
  E3(["E3: core.validation"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 --> S7
  S7 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3 err
```

## Endings

| End | Result            | When                                                                                                                                  | The caller receives                                                        | Proved by                                                                                                                                                          |
| --- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`              | Every spec passes its checks and the runners start; or the signal is already aborted and the worker halts before it starts any batch. | No value: `start` resolves.                                                | [reaction-dispatcher.test.ts](../../test/dispatcher/reaction-dispatcher.test.ts): "with the dispatcher the same worker starts, and its consumer is core.reactions" |
| E2  | `core.validation` | A spec has an empty id, an id used twice, a `core.` id without the dispatcher mark, or a `maxAttempts` below 1.                       | `start` throws the error (kind `validation`); `settled()` rejects with it. | [reaction-dispatcher.test.ts](../../test/dispatcher/reaction-dispatcher.test.ts): "a builder that returns a spec named core. without the mark is refused at start" |
| E3  | `core.validation` | `runs` claims `asyncReactions` and no consumer is the reaction dispatcher.                                                            | `start` throws the error (kind `validation`); `settled()` rejects with it. | `packages/events/src/consumers/consumers.ts:183-190`                                                                                                               |

<!-- src: packages/events/src/consumers/consumers.ts:182-190, packages/events/src/consumers/consumers.ts:212-217, packages/events/src/consumers/consumers.ts:218-220, packages/events/test/dispatcher/reaction-dispatcher.test.ts:100-113, packages/events/test/dispatcher/reaction-dispatcher.test.ts:116 -->

## Steps

- **S1** Each builder function is called with the start context; a spec you passed directly is used as it is. `consumers()` already checked the specs given directly.
- **S2** A spec's id is not empty, is used once, and is not `core.` unless the spec carries the dispatcher mark; `maxAttempts` is a whole number of at least 1.
- **S3** `runs` claims `asyncReactions` only with the reaction dispatcher among the consumers.
- **S4** Each spec and each namespace gets one runner. All runners share one owner id, a random UUID.
- **S5** An aborted signal halts the worker. Otherwise the worker halts when the signal aborts.
- **S6** The worker halts: no batch, replay or turn starts, and the timer is not set.
- **S7** The worker follows the change feed of each adapter and triggers each runner once. It sets a timer of at most 1 second that triggers runners that are due. After a halt these do nothing; `settled()` waits for the start.

<!-- src: packages/events/src/consumers/consumers.ts:175-222, packages/events/src/consumers/consumers.ts:128-132, packages/events/src/consumers/consumers.ts:106-126 -->

## Settings and limits

- `leaseMs`: setting, integer at least `3`, default `30000`; the length of each runner's lease in milliseconds.
- `batchSize`: setting, integer `1` to `1000`, default `100`; the events of one scope batch.

<!-- src: packages/events/src/consumers/consumers.ts:9-11, packages/events/src/consumers/consumers.ts:55-58 -->

## Where to go next

- [Unpark a parked stream](unpark-a-parked-stream.md): replays a stream that the runners parked.
- [Enqueue reaction jobs](enqueue-reaction-jobs.md): what the reaction dispatcher does with a batch.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
