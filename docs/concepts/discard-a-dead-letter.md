# Discard a dead letter

<!-- page: template=flow-page/1 head=e96287e7 -->

An operator removes one dead job for good, and its own accepted receipt fails with `core.job_discarded`.

<!-- src: packages/core/src/core-module/actions/discard-job.ts:9-26, packages/core/src/runtime/answer-job-commands.ts:13-44 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Take and run a job batch](take-and-run-a-job-batch.md), [Discard a dead letter](../../packages/cli/docs/flows/discard-a-dead-letter.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.discardJob"])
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
| E2 | `core.forbidden` | The caller is not an operator of the deployment, such as a person or an operator of one tenant. | 403. The job stays dead and its receipt stays `accepted`. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a user and a tenant operator are forbidden" |
| E3 | `core.validation` | `id` is past 9223372036854775807, or no `namespace` is given and no namespace or several hold the id. | 422 with a message: the id is no job id, no namespace holds the job, or several do and the message names them, sorted, and asks for `namespace`. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "an id two namespaces hold is refused as validation and works with its namespace" |
| E4 | `core.not_found` | `namespace` names no namespace of the deployment. | 404 with a message that the namespace is not known. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "an unknown namespace is not_found" |
| E5 | `ok` | The namespace holds no job of that id, the job has only its history row, or the store holds it in a state other than `dead`; a second discard is such a call. | 200 with `discarded` false. Nothing changes, and no receipt is touched. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a second discard answers false"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a discard of a command job that is not dead answers false and leaves its receipt accepted" |
| E6 | `ok` | A dead job of this id is kept in the namespace. | 200 with `discarded` true. The job is gone, its `dead` history row is kept or written, and a job's own `accepted` receipt fails with `core.job_discarded`. | [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "discard removes it and the stats count it dead before and not after"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "discard fails the job's own accepted receipt with core.job_discarded and appends its change record"; [jobs-dead-letters.test.ts](../../packages/testing/test/kernel/jobs-dead-letters.test.ts): "a dead job without a receipt is discarded without error" |

<!-- src: packages/core/src/core-module/actions/discard-job.ts:15-26, packages/core/src/core-module/job-id-pattern.ts:1, packages/core/src/core-module/policies/discard-job/operators.ts:7-15, packages/core/src/worker/resolve-job-reference.ts:24-52, packages/core/src/worker/source-of-namespace.ts:5-9, packages/core/src/runtime/answer-job-commands.ts:18-44, packages/core/src/runtime/answer-job-commands.ts:54-74, packages/data/src/sql/sql-job-discard.ts:13-31, packages/data/src/memory/memory-job-discard.ts:9-30, packages/testing/test/kernel/jobs-dead-letters.test.ts:119, packages/testing/test/kernel/jobs-dead-letters.test.ts:134, packages/testing/test/kernel/jobs-dead-letters.test.ts:158, packages/testing/test/kernel/jobs-dead-letters.test.ts:177, packages/testing/test/kernel/jobs-dead-letters.test.ts:197, packages/testing/test/kernel/jobs-dead-letters.test.ts:206, packages/testing/test/kernel/jobs-dead-letters.test.ts:232, packages/core/src/core-module/actions/dead-letter-commands.test.ts:45 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The command works at deployment scope.
- **S2** The input check: `id` 1 to 19 digits without a leading zero; optional `namespace` 1 to 200 characters.
- **S3** The rule `core.discardJob.operators` allows an operator and nobody else.
- **S4** The runtime reads the namespaces anew for each call. An `id` that is no whole number up to 9223372036854775807 is refused.
- **S5** With `namespace`, that namespace's store is read; without it, every namespace is read and the one that holds the id as a kept row or a history row is used.
- **S6** A job that is kept in its queue is discarded in one unit of its namespace and its scope. A job with only a history row answers `false`.
- **S7** The store deletes the row only where the state is `dead`. Its `dead` history row stays; when retention removed it, one is written with the job's attempts, its start and `core.job_discarded`. Death already gave back the lane count and the key.
- **S8** When the store deleted a job that carries a command id, the same unit fails the job's own receipt with `core.job_discarded` (503, `unavailable`, not retryable) and appends its change record, with the caller as actor.
- A dead job keeps its receipt `accepted` until a discard fails it. A receipt that is missing, finished, or not the job's own is left as it is, and a dead job without a receipt is discarded without error.

<!-- src: packages/core/src/core-module/actions/discard-job.ts:15-26, packages/core/src/core-module/policies/discard-job/operators.ts:7-15, packages/core/src/runtime/answer-job-commands.ts:24-43, packages/core/src/runtime/queue-sources.ts:14-40, packages/core/src/worker/resolve-job-reference.ts:28-52, packages/core/src/storage/is-job-id.ts:4-6, packages/data/src/sql/sql-job-discard.ts:18-30, packages/data/src/memory/memory-job-discard.ts:9-30, packages/core/src/worker/fail-job-receipt.ts:16-60, packages/core/src/worker/receipt-of-job.ts:12-30, packages/core/src/worker/discarded-job-wire-error.ts:7-13, packages/core/src/errors/core-error-codes.ts:102-106, packages/testing/test/kernel/jobs-dead-letters.test.ts:141, packages/testing/test/kernel/jobs-dead-letters.test.ts:167 -->

## Settings and limits

- `id` has 1 to 19 digits and no leading zero; the greatest job id is `9223372036854775807`.
- At most `200` characters in `namespace`.

<!-- src: packages/core/src/core-module/actions/discard-job.ts:19-20, packages/core/src/core-module/job-id-pattern.ts:1, packages/core/src/storage/is-job-id.ts:4-6 -->

## Where to go next

- [Replay a dead letter](replay-a-dead-letter.md): puts a dead job back to work.
- [Take and run a job batch](take-and-run-a-job-batch.md): how a job ends dead.
- [Discard a dead job](../../packages/data/docs/flows/discard-a-dead-job.md): the store's part.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
