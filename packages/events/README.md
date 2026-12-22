# @keelwerk/events

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=events (written by pnpm docs:tables) -->

| Category           | On npm | Needs                     | Works with |
| ------------------ | ------ | ------------------------- | ---------- |
| ● Runtime services | yes    | [Core](../core/README.md) | none       |

<!-- table:end -->

Runtime workers that read the event log: `consumers()` delivers events to consumers and reactions, `erasure()` finishes erasure records, and `retention()` purges expired buffers.

<!-- src: packages/events/src/index.ts:1-14 -->

## Why use it

- A stopped worker lets its batch in flight finish and starts no further batch of a scope.
- A poison event parks its stream after five attempts, and other tenants keep moving.
- A parked stream replays in chunks, each chunk moving the start of the parked row on.
- An event at the depth bound queues no reaction; each refused reaction is logged, counted and kept as a dead letter.

<!-- src: packages/events/test/consumers/consumers-worker-halt.test.ts:10, packages/events/test/consumers/consumer-runner.test.ts:136, packages/events/test/consumers/consumer-runner-replay.test.ts:49, packages/events/test/dispatcher/enqueue-reaction-jobs-depth.test.ts:91, packages/events/test/dispatcher/enqueue-reaction-jobs-depth.test.ts:114 -->

## What it adds

### Entry points

| Import               | Main exports                                       | What they give you                                                                                                                                        |
| -------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `consumers`          | `consumers`, `ConsumersOptions`, `ConsumersWorker` | A worker that runs each consumer in each namespace through one runner, and holds a lease so one process runs it at a time.                                |
| `unparkStream`       | `unparkStream`, `UnparkStreamInput`                | Replays one parked stream in chunks through the consumer's `consume`.                                                                                     |
| `reactionDispatcher` | `reactionDispatcher`, `ReactionDispatcherOptions`  | The consumer `core.reactions`, which queues a job for each async reaction that matches an event.                                                          |
| `erasure`            | `erasure`, `ErasureOptions`, `ErasureWorker`       | A worker that finishes erasure records: it shreds the subject's keys, erases the rows and streams that hold them, and records the completion.             |
| `retention`          | `retention`, `RetentionOptions`, `RetentionWorker` | A worker that removes expired receipts, transient records, job history, stream tickets and declared streams, and records a run for each scope it changed. |
| `version`            | `version`                                          | The package version string.                                                                                                                               |

<!-- src: packages/events/src/index.ts:1-14, packages/events/src/erasure/run-erasure.ts:63-77, packages/events/src/retention/retain-scope.ts:72-88 -->

### Commands

This package has no commands.

### Other parts

This package ships no module.

## Use it

Install it with `pnpm add @keelwerk/events`.

```ts
const worker = consumers({ consumers: [reactionDispatcher()], runs: ['asyncReactions'] });
const runtime = await startTestRuntime(libraryApp, { eventWorkers: [worker] });
```

- `consumers()` checks `leaseMs`, `batchSize`, and the ids and `maxAttempts` of the consumer specs you pass, when you call it; it refuses with `core.validation`. A builder function is checked when the worker starts.
- `runs: ['asyncReactions']` needs `reactionDispatcher()` among the consumers; without it `consumers()` refuses with `core.validation`.
- `worker.settled()` waits until every runner has no batch left; `worker.unpark()` replays a parked stream.
- A deployment lists `consumers()`, `erasure()` and `retention()` as its event workers; the package needs only [Core](../core/README.md).

<!-- src: packages/events/test/dispatcher/reaction-dispatcher.test.ts:85-88, packages/events/test/dispatcher/reaction-dispatcher.test.ts:109-112, packages/events/src/consumers/consumers.ts:29-44, packages/events/src/consumers/consumers.ts:54-71, packages/events/src/consumers/consumers-worker.ts:2-12, packages/core/src/events/event-worker.ts:4-5 -->

## Flows

<!-- table:flows package=events (written by pnpm docs:tables) -->

| Flow                                                                   | Starts when                                                   | Endings                     |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------- |
| [Start the consumers worker](docs/flows/start-the-consumers-worker.md) | The runtime starts the consumers worker                       | 3: 1 ok, 2 refused          |
| [Unpark a parked stream](docs/flows/unpark-a-parked-stream.md)         | A caller unparks a parked stream                              | 7: 2 ok, 4 refused, 1 other |
| [Enqueue reaction jobs](docs/flows/enqueue-reaction-jobs.md)           | The consumers runner hands a batch to the reaction dispatcher | 4: 2 refused, 2 other       |
| [Finish an erasure record](docs/flows/finish-an-erasure-record.md)     | The erasure worker takes an erasure record                    | 7: 7 other                  |
| [Erase one subject](docs/flows/erase-one-subject.md)                   | The erasure worker runs the steps of a record                 | 5: 2 refused, 3 other       |
| [Run a retention pass](docs/flows/run-a-retention-pass.md)             | A scheduled pass or `pass()` starts                           | 4: 4 other                  |
| [Retain one scope](docs/flows/retain-one-scope.md)                     | A retention pass retains one scope                            | 4: 4 other                  |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) lists them and shows which flow hands over to which.

## Error codes

<!-- table:declared-errors module=events (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- table:end -->

<!-- table:error-codes package=events (written by pnpm docs:tables) -->

| Code               | HTTP | When                                                                                                                            | Flows                                                                  |
| ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `core.not_found`   | 404  | No runner of the consumer runs in this process; or the scope is not served by this namespace.                                   | [Unpark a parked stream](docs/flows/unpark-a-parked-stream.md)         |
| `core.unavailable` | 503  | This process does not hold the consumer's lease, or the replay stops between chunks.                                            | [Unpark a parked stream](docs/flows/unpark-a-parked-stream.md)         |
| `core.validation`  | 422  | A consumer id is empty, repeated, or `core.` without the dispatcher mark; or `maxAttempts` is not a whole number of at least 1. | [Start the consumers worker](docs/flows/start-the-consumers-worker.md) |

<!-- table:end -->

## Settings and limits

### Settings

<!-- table:settings module=events (written by pnpm docs:tables) -->

| Setting             | Type                          | Range                     | Default   | What it sets                                                                              |
| ------------------- | ----------------------------- | ------------------------- | --------- | ----------------------------------------------------------------------------------------- |
| `leaseMs`           | integer                       | at least `3`              | `30000`   | `consumers()`: the lease length in milliseconds; renewed every third of it.               |
| `batchSize`         | integer                       | `1` to `1000`             | `100`     | `consumers()`: events per scope batch.                                                    |
| `queued`            | integer                       | `1` to `2386092940`       | `10000`   | `reactionDispatcher()`: the queue cap of a scope; above 90 percent of it the lane pauses. |
| `holdMs`            | integer                       | at least `1`              | `1000`    | `reactionDispatcher()`: milliseconds a scope is held when its lane is full.               |
| `maxDepth`          | integer                       | `1` to `2147483646`       | `64`      | `reactionDispatcher()`: the longest chain of reactions an event may start.                |
| `pollMs`            | integer                       | at least `1`              | `1000`    | `erasure()`: milliseconds between two ledger polls.                                       |
| `pageSize`          | integer                       | at least `1`              | `100`     | `erasure()`: rows read per page in an erasure step.                                       |
| `intervalMs`        | integer                       | `1` to `9007199254740991` | `3600000` | `retention()`: milliseconds between two scheduled passes.                                 |
| `batchSize`         | integer                       | `1` to `100000`           | `1000`    | `retention()`: rows removed per batch.                                                    |
| `pageSize`          | integer                       | `1` to `100000`           | `100`     | `retention()`: rows read per page.                                                        |
| `maxBatchesPerPass` | integer                       | `1` to `1000000`          | `100`     | `retention()`: batches per scope in one pass.                                             |
| `transientRecords`  | duration                      | at least the feed horizon | `P7D`     | `retention()`: how long receipt change records are kept.                                  |
| `jobHistory`        | duration                      | a duration                | `P7D`     | `retention()`: how long finished job history is kept.                                     |
| `streamTickets`     | duration                      | a duration                | `P1D`     | `retention()`: how long expired stream tickets are kept; not run at deployment scope.     |
| `window`            | `{ start, end }` with `HH:MM` | start and end differ      | none      | `retention()`: the daily window, in UTC, in which scheduled passes start.                 |

<!-- src: packages/events/src/consumers/consumers.ts:9-11, packages/events/src/dispatcher/reaction-dispatcher.ts:24-26, packages/events/src/erasure/erasure.ts:34-35, packages/events/src/retention/create-retention.ts:18-21, packages/events/src/retention/create-retention.ts:92-110 -->

<!-- table:end -->

A deployment passes these values to the builder it calls when it builds the worker.

<!-- src: packages/core/src/events/event-worker.ts:4-5 -->

### Fixed limits

| Limit                                                      | Value       | Applies to             |
| ---------------------------------------------------------- | ----------- | ---------------------- |
| Time a stop waits for a lease hand-over after its deadline | `1000` ms   | `consumers()` stop     |
| Hold after a limit without a retry hint                    | `1000` ms   | a consumer's scope     |
| Attempts on one event before its stream is parked          | `5`         | a consumer             |
| Share of `queued` above which the reaction lane pauses     | 90 percent  | `reactionDispatcher()` |
| Records read per erasure ledger page                       | `500`       | `erasure()`            |
| Lease length of the retention worker                       | `300000` ms | `retention()`          |

<!-- src: packages/events/src/consumers/hand-over-lease.ts:4, packages/events/src/consumers/create-consumer-runner.ts:28-29, packages/events/src/dispatcher/pause-scope-at-cap.ts:18, packages/events/src/erasure/erasure.ts:12, packages/events/src/retention/create-retention.ts:23 -->

## Related packages

<!-- table:related package=events (written by pnpm docs:tables) -->

| Package                                             | Relation   | What it adds here                                                            |
| --------------------------------------------------- | ---------- | ---------------------------------------------------------------------------- |
| [Core](../core/README.md)                           | needs      | The types, error kinds and reaction queue the workers use.                   |
| [PostgreSQL adapter](../adapter-postgres/README.md) | works with | Runs the package's PostgreSQL tests of the consumers, erasure and retention. |

<!-- table:end -->
