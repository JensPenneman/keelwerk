# Resume a queue

<!-- page: template=flow-page/1 head=9b7523a9 -->

An operator removes the pause of one queue, namespace and scope, so workers take from it again.

<!-- src: packages/core/src/core-module/actions/resume-queue.ts:9-33, packages/core/src/runtime/answer-queue-pauses.ts:77-86 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Resume a queue](../../packages/cli/docs/flows/resume-a-queue.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.resumeQueue"])
  S1[["Life of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule allows the operator?"}
  S4{"Store keeps queue pauses?"}
  S5{"A pause of this key is stored?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| E4
  click S1 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E5 ok
  class E1,E2,E3 err
  class S1 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `queue` or `namespace` is empty or too long, or `scopeId` is not a UUID. | 422 with the schema's issues, one for each field that fails. | `packages/core/src/invoker/stages/validate.ts:30-36` |
| E2 | `core.forbidden` | The caller is not an operator of the deployment, such as a person or an operator of one tenant. | 403. Nothing is removed. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "a non-operator and a tenant operator are refused" |
| E3 | `core.unsupported` | The adapter's control unit holds no queue pauses. | 422: "The control adapter has no queue pauses." | `packages/core/src/control/create-control-pauses.ts:7-12` |
| E4 | `ok` | A pause of exactly this queue, namespace and scope was stored and is removed. | 200 with `resumed` true; a repeat with the same command id gets the same answer. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "core.pauseQueue and core.resumeQueue answer over the operator carrier" |
| E5 | `ok` | No pause of exactly this key is stored, which includes a namespace the deployment does not know. | 200 with `resumed` false. Nothing changes. | [queue-pauses.test.ts](../../packages/testing/test/kernel/queue-pauses.test.ts): "core.pauseQueue and core.resumeQueue answer over the operator carrier" |

<!-- src: packages/core/src/core-module/actions/resume-queue.ts:24-29, packages/core/src/core-module/policies/resume-queue/operators.ts:7-15, packages/core/src/runtime/answer-queue-pauses.ts:77-86, packages/core/src/control/create-control-pauses.ts:7-12, packages/data/src/sql/sql-queue-pauses.ts:66-75, packages/data/src/memory/memory-queue-pauses.ts:29-32, packages/testing/test/kernel/queue-pauses.test.ts:20, packages/testing/test/kernel/queue-pauses.test.ts:78 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The command works at deployment scope.
- **S2** The input check: `queue` 1 to 200 characters; optional `namespace` 1 to 200; optional `scopeId` a UUID. There is no `reason`.
- **S3** The rule `core.resumeQueue.operators` allows an operator and nobody else.
- **S4** The call opens a deployment-scope unit of the control namespace and reaches the store of pauses.
- **S5** The store deletes the row of exactly the given key. A pause of the whole queue stays when only one scope is resumed.
- A resume wakes no worker. A queue with a pause is never at rest, so the next sweep reads the pauses and takes from the queue again.

<!-- src: packages/core/src/core-module/actions/resume-queue.ts:24-29, packages/core/src/core-module/policies/resume-queue/operators.ts:7-15, packages/core/src/control/create-control-pauses.ts:18-29, packages/data/src/sql/sql-queue-pauses.ts:66-75, packages/core/src/worker/queue-fetcher.ts:225-226, packages/testing/test/kernel/queue-pauses-workers.test.ts:48 -->

## Settings and limits

- At most `200` characters in `queue` and in `namespace`.
- A resume takes effect at the next sweep; a poll comes about every second.

<!-- src: packages/core/src/core-module/actions/resume-queue.ts:25-27, packages/core/src/worker/queue-fetcher.ts:225-226, packages/core/src/worker/queue-fetcher.ts:277-298 -->

## Where to go next

- [Take and run a job batch](take-and-run-a-job-batch.md): how a fetcher takes from a queue again.
- [Pause a queue](pause-a-queue.md): stores a pause.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
