# Unpark a parked stream

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller replays one parked stream of a consumer, chunk by chunk, and gets the position the stream was parked at, or `null` when it is not parked.

<!-- src: packages/events/src/consumers/consumers.ts:264-275, packages/events/src/consumers/create-consumer-runner.ts:299-321, packages/events/src/consumers/unpark-stream.ts:63-163 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md), [Unpark a stream](../../../../docs/concepts/unpark-a-stream.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller unparks a parked stream"])
  S1{"Runner of the consumer runs in this namespace?"}
  S2{"Lease held and runner not stopping?"}
  S3{"Scope served by this namespace?"}
  S4{"Stream still parked?"}
  S5["Consume one chunk of parked events"]
  S6{"Chunk fails?"}
  S7{"Stream fully replayed?"}
  S8{"Lease still held?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok 200"])
  E5(["E5: passed through"])
  E6(["E6: ok 200"])
  E7(["E7: core.unavailable 503"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"yes"| E6
  S7 -->|"no"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E6 ok
  class E1,E2,E3,E5,E7 err
```

## Endings

| End | Result             | When                                                                                                               | The caller receives                                                                       | Proved by                                                                                                                                                                                                                        |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found`   | No runner of the consumer runs in this process for the namespace.                                                  | 404: "No runner of the consumer ... runs in this process."                                | `packages/events/src/consumers/consumers.ts:270-272`                                                                                                                                                                             |
| E2  | `core.unavailable` | This process does not hold the consumer's lease, or the runner is stopping.                                        | 503: "This process does not hold the lease of the consumer."                              | [consumer-runner-stop.test.ts](../../test/consumers/consumer-runner-stop.test.ts): "only the holder of the lease unparks: a standby and a stopped runner refuse"                                                                 |
| E3  | `core.not_found`   | The scope is not served by this namespace.                                                                         | 404: "The scope is not served by this namespace."                                         | `packages/events/src/consumers/create-consumer-runner.ts:306-309`                                                                                                                                                                |
| E4  | `ok`               | The stream is not parked when the replay begins; no chunk runs.                                                    | 200 with `null`.                                                                          | `packages/events/src/consumers/unpark-stream.ts:98-99`                                                                                                                                                                           |
| E5  | `passed through`   | A chunk fails. When the chunk had consumed events, the stream is parked again from the start of the failing chunk. | The chunk's error, unchanged; its kind sets the status.                                   | [consumer-runner-replay.test.ts](../../test/consumers/consumer-runner-replay.test.ts): "a chunk that fails after committed chunks parks the stream at the start of the failing chunk, and a later replay delivers the rest once" |
| E6  | `ok`               | The last chunk is replayed and the parked row is removed.                                                          | 200 with the position the row had when the replay began.                                  | [consumer-runner-replay.test.ts](../../test/consumers/consumer-runner-replay.test.ts): "a long parked stream replays in several units, each moving the start of the parked row on"                                               |
| E7  | `core.unavailable` | The lease is lost or the runner stops between two chunks.                                                          | 503: "The replay stopped before it ended; the stream stays parked from where it stopped." | [consumer-runner-replay.test.ts](../../test/consumers/consumer-runner-replay.test.ts): "a replay stops between chunks when the runner may not go on, and the stream stays parked from there"                                     |

<!-- src: packages/events/src/consumers/consumers.ts:270-273, packages/events/src/consumers/create-consumer-runner.ts:303-309, packages/events/src/consumers/unpark-stream.ts:98-99, packages/events/src/consumers/unpark-stream.ts:124-149, packages/events/src/consumers/unpark-stream.ts:155-161, packages/events/src/consumers/consumers.ts:270-272 -->

## Steps

- **S1** The worker finds the runner of the consumer and namespace it names; a consumer that runs elsewhere is not found here.
- **S2** The runner's lease must be held and the runner must not be stopping; a standby or a stopped runner refuses.
- **S3** The scope must be served by the runner's namespace.
- **S4** The parked row of the stream is read under the scope's checkpoint lock. A stream with no parked row is not replayed.
- **S5** A chunk reads up to `batchSize` events from the row's start, keeps those at or before the checkpoint and matching the stream's selector, and consumes them.
- **S6** A failing chunk is not retried here: when it had consumed events, the stream is parked again from the chunk's start, and the error is thrown.
- **S7** A chunk that is not the last moves the row's start on and keeps its attempts and error; the last chunk removes the row.
- **S8** Between chunks the lease is checked again. A chunk runs inside the scope's unit with a deadline of `max(1, floor(leaseMs / 3))` milliseconds.

<!-- src: packages/events/src/consumers/consumers.ts:264-275, packages/events/src/consumers/create-consumer-runner.ts:299-321, packages/events/src/consumers/unpark-stream.ts:78-126, packages/events/src/consumers/create-consumer-runner.ts:63 -->

## Settings and limits

- `batchSize`: setting, integer `1` to `1000`, default `100`; the events one chunk reads.
- `leaseMs`: setting, integer at least `3`, default `30000`; a chunk's deadline is a third of it, rounded down, and at least `1` millisecond.

<!-- src: packages/events/src/consumers/consumers.ts:9-11, packages/events/src/consumers/consumers.ts:55-58, packages/events/src/consumers/create-consumer-runner.ts:63 -->

## Where to go next

- [Start the consumers worker](start-the-consumers-worker.md): starts the runners whose lease this flow needs.
- [Unpark a stream](../../../../docs/concepts/unpark-a-stream.md): the operator command that asks for this replay.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
