# Replay a dead letter

<!-- page: template=flow-page/1 head=96f8a7c9 -->

An operator puts one dead job back in its queue with its attempts started again, so a worker runs it once more.

<!-- src: packages/core/src/core-module/actions/replay-job.ts:9-26, packages/core/src/runtime/answer-job-commands.ts:13-44 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Take and run a job batch](take-and-run-a-job-batch.md), [Replay a dead letter](../../packages/cli/docs/flows/replay-a-dead-letter.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.replayJob"])
  S1[["Life of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule allows the operator?"}
  S4{"Id is a job id?"}
  S5{"Namespace named but unknown?"}
  S6{"A namespace is named, or exactly one holds the id?"}
  S7{"The job is kept in its queue?"}
  S8{"The store holds it dead?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.not_found 404"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E5
  S8 -->|"yes"| E6
  click S1 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5,E6 ok
  class E1,E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `id` is not 1 to 19 digits without a leading zero, or `namespace` is empty or too long. | 422 with the schema's issues, one for each field that fails. | [dead-letter-commands.test.ts](../../packages/core/src/core-module/actions/dead-letter-commands.test.ts): "input: id is 1 to 19 digits without a leading zero, namespace is optional" |
| E2 | `core.forbidden` | The caller is not an operator of the deployment, such as a person or an operator of one tenant. | 403. The job stays dead. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a user and a tenant operator are forbidden" |
| E3 | `core.validation` | `id` is past 9223372036854775807, or no `namespace` is given and no namespace or several hold the id. | 422 with a message: the id is no job id, no namespace holds the job, or several do and the message names them, sorted, and asks for `namespace`. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "an id two namespaces hold is refused as validation and works with its namespace" |
| E4 | `core.not_found` | `namespace` names no namespace of the deployment. | 404 with a message that the namespace is not known. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "an unknown namespace is not_found" |
| E5 | `ok` | The namespace holds no job of that id, the job has only its history row, or the store holds it in a state other than `dead`. | 200 with `replayed` false. Nothing changes. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a second discard answers false"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a discard of a command job that is not dead answers false and leaves its receipt accepted"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a replay answers false and changes nothing when the namespace holds no job of that id"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a replay answers false and changes nothing when the job has only its history row"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a replay answers false and changes nothing when the job is not dead" |
| E6 | `ok` | A dead job of this id is kept in the namespace. | 200 with `replayed` true. The job is `available` with attempt 0, or `waiting` behind a live job of its FIFO key. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "replay makes a dead letter available with attempt 0"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a dead command job keeps its receipt accepted and its replay runs it to success" |

<!-- src: packages/core/src/core-module/actions/replay-job.ts:15-26, packages/core/src/core-module/job-id-pattern.ts:1, packages/core/src/core-module/policies/replay-job/operators.ts:7-15, packages/core/src/worker/resolve-job-reference.ts:24-52, packages/core/src/worker/source-of-namespace.ts:5-9, packages/core/src/runtime/answer-job-commands.ts:18-44, packages/core/src/runtime/answer-job-commands.ts:54-74, packages/data/src/sql/sql-job-replay.ts:18-61, packages/data/src/memory/memory-job-replay.ts:11-40, packages/testing/test/kernel/jobs-dead-letters.test.ts:119, packages/testing/test/kernel/jobs-dead-letters.test.ts:134, packages/testing/test/kernel/jobs-dead-letters.test.ts:158, packages/testing/test/kernel/jobs-dead-letters.test.ts:177, packages/testing/test/kernel/jobs-dead-letters.test.ts:197, packages/testing/test/kernel/jobs-dead-letters.test.ts:206, packages/testing/test/kernel/jobs-dead-letters.test.ts:232, packages/testing/test/kernel/jobs-dead-letters.test.ts:311, packages/core/src/core-module/actions/dead-letter-commands.test.ts:45 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The command works at deployment scope.
- **S2** The input check: `id` 1 to 19 digits without a leading zero; optional `namespace` 1 to 200 characters.
- **S3** The rule `core.replayJob.operators` allows an operator and nobody else.
- **S4** The runtime reads the namespaces anew for each call. An `id` that is no whole number up to 9223372036854775807 is refused.
- **S5** With `namespace`, that namespace's store is read; without it, every namespace is read and the one that holds the id as a kept row or a history row is used.
- **S6** A job that is kept in its queue is replayed in one unit of its namespace and its scope. A job with only a history row answers `false`.
- **S7** The store writes only where the state is `dead`. It sets the attempt and the lost leases to 0, the run time to the time of the replay, clears worker, lease and start, and deletes the history row.
- **S8** The job becomes `waiting` while another job of its FIFO key that is not dead is kept; otherwise `available`, counted on its lane, and its queue is marked takeable.
- A replay leaves the job's own receipt `accepted`, and the running job takes it over and completes it. A dead job keeps its receipt `accepted`; only a discard fails it. A dead job whose receipt was stored `failed` before this rule keeps it: its replay answers that failure and runs nothing. The replayed job ends `failed` with that error at once: it is not retried and does not come back as a dead letter.
- A reaction buried at the depth bound is replayed like any dead job. It runs once, and the reactions of its own events meet the bound.

<!-- src: packages/core/src/core-module/actions/replay-job.ts:15-26, packages/core/src/core-module/policies/replay-job/operators.ts:7-15, packages/core/src/runtime/answer-job-commands.ts:24-31, packages/core/src/runtime/queue-sources.ts:14-40, packages/core/src/worker/resolve-job-reference.ts:28-52, packages/core/src/storage/is-job-id.ts:4-6, packages/data/src/sql/sql-job-replay.ts:27-60, packages/data/src/memory/memory-job-replay.ts:11-40, packages/core/src/write-path/insert-pending-receipt.ts:41, packages/core/src/write-path/replay-receipt.ts:41-49, packages/core/src/worker/run-action-job.ts:170-176, packages/testing/test/kernel/jobs-dead-letters.test.ts:232, packages/testing/test/kernel/dead-job-failed-receipt.test.ts:62, packages/testing/test/kernel/reaction-dead-letters.test.ts:57 -->

## Settings and limits

- `id` has 1 to 19 digits and no leading zero; the greatest job id is `9223372036854775807`.
- At most `200` characters in `namespace`.

<!-- src: packages/core/src/core-module/actions/replay-job.ts:19-20, packages/core/src/core-module/job-id-pattern.ts:1, packages/core/src/storage/is-job-id.ts:4-6 -->

## Where to go next

- [Discard a dead letter](discard-a-dead-letter.md): removes a dead job for good.
- [Take and run a job batch](take-and-run-a-job-batch.md): how a worker takes the replayed job.
- [Replay a dead job](../../packages/data/docs/flows/replay-a-dead-job.md): the store's part.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
