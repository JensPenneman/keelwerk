# Unpark a stream

<!-- page: template=flow-page/1 head=b418c362 -->

An operator replays one parked stream of a consumer through the consumers worker of the process the call reaches, and gets the position the stream was parked at.

<!-- src: packages/core/src/core-module/actions/unpark-stream.ts:11-30, packages/core/src/runtime/answer-consumer-commands.ts:8-46 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Unpark a stream](../../packages/cli/docs/flows/unpark-a-stream.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.unparkStream"])
  S1[["Life of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule allows the operator?"}
  S4{"A worker of this process offers unpark?"}
  S5{"A worker runs the consumer for the namespace?"}
  S6[["Unpark a parked stream"]]
  S7{"Replay ends?"}
  S8{"Stream was parked?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.not_found 404"])
  E5(["E5: passed through"])
  E6(["E6: ok 200"])
  E7(["E7: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  click S1 href "life-of-an-action-call.md"
  click S6 href "../../packages/events/docs/flows/unpark-a-parked-stream.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6,E7 ok
  class E1,E2,E3,E4,E5 err
  class S1,S6 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md), [Unpark a parked stream](../../packages/events/docs/flows/unpark-a-parked-stream.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `consumer`, `namespace` or `streamType` is empty or longer than 200 characters, `scopeId` or `streamId` is not a lowercase UUID, or a field is missing. | 422 with the schema's issues, one for each field that fails. | [consumer-actions.test.ts](../../packages/core/src/core-module/actions/consumer-actions.test.ts): "consumer, namespace and stream type are 1 to 200 characters, scope id and stream id are lowercase uuids, nothing is optional" |
| E2 | `core.forbidden` | The caller is not an operator of the deployment. | 403. Nothing is replayed. | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "a user and a tenant operator are refused for both actions, and the stream stays parked" |
| E3 | `core.unavailable` | No event worker of this process offers `unpark`. | 503: "This process runs no consumers: send the command to a process that runs the consumers worker." | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "a process without a consumers worker answers unavailable"; [answer-consumer-commands.test.ts](../../packages/core/src/runtime/answer-consumer-commands.test.ts): "no worker offers unpark: unavailable" |
| E4 | `core.not_found` | No worker of this process runs the consumer for the namespace, or the scope is not served by the namespace (the runner answers "The scope is not served by this namespace."), which is also the answer of a process whose role does not start the consumers worker. | 404: "No runner of the consumer <consumer> runs in this process." | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "core.unparkStream for a consumer this process does not run is not_found"; [answer-consumer-commands.test.ts](../../packages/core/src/runtime/answer-consumer-commands.test.ts): "a worker that answers not_found passes to the next; when every one does, not_found is thrown" |
| E5 | `passed through` | The worker refuses or the replay fails: this process does not hold the lease, a chunk fails, or the replay stops between two chunks. | The worker's error, unchanged. [Unpark a parked stream](../../packages/events/docs/flows/unpark-a-parked-stream.md) lists each. | [answer-consumer-commands.test.ts](../../packages/core/src/runtime/answer-consumer-commands.test.ts): "another error of a worker is thrown at once and the next worker is not asked" |
| E6 | `ok` | The stream is not parked when the replay begins. | 200 with `replayedFrom` null. | [answer-consumer-commands.test.ts](../../packages/core/src/runtime/answer-consumer-commands.test.ts): "a null position answers replayedFrom null" |
| E7 | `ok` | The stream is replayed and its parked row removed. | 200 with `replayedFrom`, the position it was parked at, a decimal string. A repeat with the same command id gets the same answer and replays nothing. | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "core.unparkStream replays the stream, answers the position it was parked at, and a second call answers null"; [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "a second call with the same command id answers the first answer and replays nothing" |

<!-- src: packages/core/src/core-module/actions/unpark-stream.ts:16-30, packages/core/src/core-module/policies/unpark-stream/operators.ts:7-15, packages/core/src/runtime/answer-consumer-commands.ts:17-45, packages/events/src/consumers/consumers.ts:264-274, packages/events/src/consumers/create-consumer-runner.ts:299-322, packages/testing/test/kernel/consumers-operator.test.ts:97, packages/testing/test/kernel/consumers-operator.test.ts:117, packages/testing/test/kernel/consumers-operator.test.ts:128, packages/testing/test/kernel/consumers-operator.test.ts:146, packages/testing/test/kernel/consumers-operator.test.ts:167, packages/core/src/core-module/actions/consumer-actions.test.ts:61, packages/core/src/runtime/answer-consumer-commands.test.ts:32, packages/core/src/runtime/answer-consumer-commands.test.ts:44, packages/core/src/runtime/answer-consumer-commands.test.ts:58, packages/core/src/runtime/answer-consumer-commands.test.ts:67, packages/core/src/runtime/answer-consumer-commands.test.ts:76 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The command works at deployment scope.
- **S2** The input check: `consumer`, `namespace` and `streamType` 1 to 200 characters, `scopeId` and `streamId` lowercase UUIDs, none optional. The values are those `core.consumerList` lists for the stream, and `namespace` is the id its document names.
- **S3** The rule `core.unparkStream.operators` allows an operator and nobody else.
- **S4** The runtime answers the command, and the action's own decide is never reached. With a command id, a repeat gets the first answer and replays nothing.
- **S5** The event workers that offer `unpark` are asked in order. A `core.not_found` passes the call to the next, and the last one is the answer. Any other error ends the call with it.
- **S6** The worker replays the stream through the runner of the consumer in this process, only while that runner holds the consumer's lease, from the position it was parked at. The replay runs the consumer's own code in the unit of the stream's scope.
- Nothing routes the call to the process that holds the lease, so the process the call reaches answers.
- Every configured event worker is asked, also in a process whose role does not start it, and there it answers `core.not_found`.

<!-- src: packages/core/src/core-module/actions/unpark-stream.ts:16-30, packages/core/src/core-module/policies/unpark-stream/operators.ts:7-15, packages/core/src/runtime/answer-consumer-commands.ts:17-45, packages/core/src/runtime/control-commands-of.ts:20-55, packages/events/src/consumers/consumers.ts:264-274, packages/events/src/consumers/create-consumer-runner.ts:299-322, packages/events/src/consumers/unpark-stream.ts:64-130 -->

## Settings and limits

- At most `200` characters in `consumer`, `namespace` and `streamType`.

<!-- src: packages/core/src/core-module/actions/unpark-stream.ts:19-25 -->

## Where to go next

- [Unpark a parked stream](../../packages/events/docs/flows/unpark-a-parked-stream.md): the replay, chunk by chunk.
- [List consumers](list-consumers.md): lists the parked streams and the values this call takes.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
