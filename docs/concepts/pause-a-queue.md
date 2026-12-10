# Pause a queue

<!-- page: template=flow-page/1 head=9b7523a9 -->

An operator pauses a queue, in one namespace or all and for one scope or all, so workers take nothing from it.

<!-- src: packages/core/src/core-module/actions/pause-queue.ts:11-36, packages/core/src/runtime/answer-queue-pauses.ts:27-57 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Pause a queue](../../packages/cli/docs/flows/pause-a-queue.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.pauseQueue"])
  S1[["Life of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule allows the operator?"}
  S4{"Named namespace exists?"}
  S5{"Store keeps queue pauses?"}
  S6["Store the pause row"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.unsupported 422"])
  E5(["E5: ok 200"])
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
  S6 --> E5
  click S1 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `queue` or `reason` is empty or too long, `namespace` is empty or too long, or `scopeId` is not a UUID. | 422 with the schema's issues, one for each field that fails. | `packages/core/src/invoker/stages/validate.ts:30-36` |
| E2 | `core.forbidden` | The caller is not an operator of the deployment, such as a person or an operator of one tenant. | 403. Nothing is stored. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "a non-operator and a tenant operator are refused" |
| E3 | `core.not_found` | `namespace` names neither the control namespace nor a known namespace. | 404: "The deployment has no namespace "<namespace>"." Nothing is stored. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "a pause naming an unknown namespace is not_found and stores nothing" |
| E4 | `core.unsupported` | The adapter's control unit holds no queue pauses. | 422: "The control adapter has no queue pauses." | `packages/core/src/control/create-control-pauses.ts:7-12` |
| E5 | `ok` | The pause row is stored, or replaces the row of the same key. | 200 with `namespace`, `queue`, `scopeId`, `pausedBy`, `reason` and `pausedAt`; a repeat with the same command id gets the same answer. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "core.pauseQueue and core.resumeQueue answer over the operator carrier"; [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "a pause of the control namespace and of an app namespace is stored" |

<!-- src: packages/core/src/core-module/actions/pause-queue.ts:26-31, packages/core/src/core-module/policies/pause-queue/operators.ts:7-15, packages/core/src/runtime/answer-queue-pauses.ts:34-57, packages/core/src/control/create-control-pauses.ts:7-12, packages/core/src/runtime/answer-command-twice.ts:18-35, packages/testing/test/kernel/queue-pauses.test.ts:20, packages/testing/test/kernel/queue-pauses.test.ts:57, packages/testing/test/kernel/queue-pauses.test.ts:70, packages/testing/test/kernel/queue-pauses.test.ts:78 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The command works at deployment scope.
- **S2** The input check: `queue` 1 to 200 characters; optional `namespace` 1 to 200; optional `scopeId` a UUID; `reason` 1 to 500.
- **S3** The rule `core.pauseQueue.operators` allows an operator and nobody else.
- **S4** The runtime answers the command. An absent `namespace` pauses the queue in every namespace, namespaces provisioned after the pause included.
- **S5** The call opens a deployment-scope unit of the control namespace and reaches the store of pauses.
- **S6** The row is keyed by namespace, queue and scope, with an absent part as null. A second pause of one key replaces `pausedBy`, `reason` and `pausedAt`.
- Each worker reads the pauses once per sweep, so a pause holds one sweep after it is stored. A job taken before it runs to its end.

- An absent `scopeId` pauses every scope. A `scopeId` pauses the lanes of exactly that scope; the id of a backend does not pause its tenants.
- A paused job keeps its place, its attempt count and its timers. The other scopes of the namespace are still taken.

<!-- src: packages/core/src/core-module/actions/pause-queue.ts:11-25, packages/core/src/core-module/actions/pause-queue.ts:26-31, packages/core/src/core-module/policies/pause-queue/operators.ts:7-15, packages/core/src/runtime/answer-queue-pauses.ts:33-48, packages/core/src/control/create-control-pauses.ts:18-29, packages/data/src/sql/sql-queue-pauses.ts:46-65, packages/data/src/memory/memory-queue-pauses.ts:25-28, packages/core/src/worker/queue-fetcher.ts:215-240, packages/testing/test/kernel/queue-pauses-workers.test.ts:129, packages/testing/test/kernel/queue-pauses-workers.test.ts:153, packages/testing/test/kernel/queue-pauses-workers.test.ts:244 -->

## Settings and limits

- At most `200` characters in `queue` and in `namespace`; at most `500` in `reason`.
- A pause holds at the latest one sweep after it is stored; a poll comes about every second.

<!-- src: packages/core/src/core-module/actions/pause-queue.ts:27-30, packages/core/src/worker/queue-fetcher.ts:215, packages/core/src/worker/queue-fetcher.ts:277-298 -->

## Where to go next

- [Take and run a job batch](take-and-run-a-job-batch.md): how a fetcher skips a paused queue.
- [Resume a queue](resume-a-queue.md): removes a pause.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
