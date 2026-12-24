# Inspect the queues

<!-- page: template=flow-page/1 head=8f8e01b0 -->

An operator reads the statistics, the busiest lanes and the jobs of every queue, and asks why one job waits, without seeing job input.

<!-- src: packages/core/src/core-module/actions/job-stats.ts:11-28, packages/core/src/core-module/actions/job-lanes.ts:10-26, packages/core/src/core-module/actions/job-list.ts:10-28, packages/core/src/core-module/actions/job-explanation.ts:10-26, packages/core/src/runtime/answer-job-queries.ts:58-66 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Inspect the queues](../../packages/cli/docs/flows/inspect-the-queues.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that these four queries' schemas, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls a job query"])
  S1[["Life of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule allows the operator?"}
  S4{"Id, if given, within the bigint range?"}
  S5{"Namespace and backend known?"}
  S6{"Does the call explain a job?"}
  S7["Read the statistics, lanes or jobs"]
  S8{"Namespace named?"}
  S9{"One namespace holds the id?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.validation 422"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| S7
  S7 --> E5
  S6 -->|"yes"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| E6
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
| E1 | `core.validation` | A member does not fit its schema, such as a `limit` above 1000. | 422 with the schema's issues, one for each member that fails. | `packages/core/src/invoker/stages/validate.ts:30-36` |
| E2 | `core.forbidden` | The caller is not an operator of the deployment, such as a person. | 403. Nothing is read. | [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "the job queries are refused to a signed-in user" |
| E3 | `core.not_found` | `namespace` names no namespace this process serves, or `backendId` names no backend. | 404: "The namespace <namespace> is not known." or "The backend <backendId> is not known." | [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "an unknown namespace is not_found"; [backend-scope-ids.test.ts](../../packages/core/src/control/backend-scope-ids.test.ts): "an unknown backend is not_found, and its tenants are not read" |
| E4 | `core.validation` | An `id` above 9223372036854775807, with or without `namespace`, or, without `namespace`, an `id` that no or several namespaces hold. | 422 with a message that names the holders, sorted. Nothing of the job is shown. | [resolve-job-reference.test.ts](../../packages/core/src/worker/resolve-job-reference.test.ts): "refuses an id that is no job id before any read"; [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "an id two namespaces hold is refused as validation naming both; with namespace it is explained"; [jobs-inspection-answers.test.ts](../../packages/testing/test/kernel/jobs-inspection-answers.test.ts): "an id above 9223372036854775807 is validation before its namespace is judged, known or not" |
| E5 | `ok` | `core.jobStats`, `core.jobLanes` or `core.jobList` read the namespaces. | 200. `core.jobStats` answers `items`; `core.jobLanes` and `core.jobList` answer `items` and `truncated`. | [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "core.jobStats answers per namespace and counts dead letters; backendId keeps the backend's and its tenants' scopes"; [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "core.jobList cuts at the limit and says so"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "core.jobStats carries nextDueAt and core.jobLanes oldestDueAt as text"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "core.jobLanes of equal due across namespaces: the lane that runs more leads, then the one that queues more" |
| E6 | `ok` | `core.jobExplanation` finds the job, or `namespace` is named and the job has no row. | 200 with the explanation: `state`, `detail` and what applies to the state; the rest is `null`. | [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "core.jobExplanation resolves an id that one namespace holds"; [jobs-inspection.test.ts](../../packages/testing/test/kernel/jobs-inspection.test.ts): "core.jobExplanation of a cancelled job is gone and carries the cancelled outcome"; [jobs-inspection-answers.test.ts](../../packages/testing/test/kernel/jobs-inspection-answers.test.ts): "a dead job lists and explains with its history error and its stored metadata"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "a scheduled job explains with its due time"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "a follower of a key explains as waiting behind that key"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "a running job explains with its worker and lease, and lists them"; [jobs-inspection-documents.test.ts](../../packages/testing/test/kernel/jobs-inspection-documents.test.ts): "a finished job and an unknown id explain as gone with their detail" |

<!-- src: packages/core/src/core-module/actions/job-stats.ts:19-23, packages/core/src/core-module/actions/job-lanes.ts:17-21, packages/core/src/core-module/actions/job-list.ts:18-23, packages/core/src/core-module/actions/job-explanation.ts:18-21, packages/core/src/core-module/policies/job-stats/operators.ts:7-15, packages/core/src/worker/source-of-namespace.ts:5-9, packages/core/src/control/backend-scope-ids.ts:6-14, packages/core/src/worker/resolve-job-reference.ts:24-52, packages/core/src/storage/is-job-id.ts:4-6, packages/core/src/runtime/answer-job-queries.ts:82-101, packages/core/src/runtime/answer-job-queries.ts:174-190, packages/core/src/core-module/job-explanation-document.ts:7-24, packages/core/src/runtime/job-explanation-document-of.ts:27-48, packages/testing/test/kernel/jobs-inspection.test.ts:97, packages/testing/test/kernel/jobs-inspection.test.ts:115, packages/testing/test/kernel/jobs-inspection.test.ts:127, packages/testing/test/kernel/jobs-inspection.test.ts:184, packages/testing/test/kernel/jobs-inspection.test.ts:207, packages/testing/test/kernel/jobs-inspection.test.ts:223, packages/testing/test/kernel/jobs-inspection.test.ts:241, packages/testing/test/kernel/jobs-inspection.test.ts:252, packages/testing/test/kernel/jobs-inspection.test.ts:265, packages/testing/test/kernel/jobs-inspection.test.ts:279, packages/core/src/control/backend-scope-ids.test.ts:35, packages/core/src/worker/resolve-job-reference.test.ts:12, packages/testing/test/kernel/jobs-inspection-answers.test.ts:150, packages/testing/test/kernel/jobs-inspection-answers.test.ts:188, packages/testing/test/kernel/jobs-inspection-documents.test.ts:67, packages/testing/test/kernel/jobs-inspection-documents.test.ts:83, packages/testing/test/kernel/jobs-inspection-documents.test.ts:100, packages/testing/test/kernel/jobs-inspection-documents.test.ts:123, packages/testing/test/kernel/jobs-inspection-documents.test.ts:147, packages/testing/test/kernel/jobs-inspection-documents.test.ts:160 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The queries work at deployment scope.
- **S2** The input check. `core.jobStats`: optional `queue` and `namespace` of 1 to 200 characters, optional `backendId` as a UUID. `core.jobLanes`: `queue`, `namespace` and an integer `limit` from 1 to 1000.
- **S3** The rules `core.jobStats.operators`, `core.jobLanes.operators`, `core.jobList.operators` and `core.jobExplanation.operators` allow an operator and nobody else.
- **S4** The runtime answers after the pipeline has accepted the call. `core.jobExplanation` refuses an `id` above 9223372036854775807 before it judges the `namespace` and before any job is read; the other three queries take no `id`.
- **S5** The runtime reads the namespaces on every call: each namespace of an app that the process serves, then the control namespace. A `namespace` must be one of them, and a `backendId` must name a backend.
- **S6** `core.jobExplanation` asks why one job waits. The other three queries read many jobs.
- **S7** Each namespace is read in a read-only unit, and the answers are joined.
- **S8** `core.jobExplanation` with a `namespace` reads that namespace; its answer may be `gone`.
- **S9** Without `namespace`, the one namespace that holds the id is the job's; none or several end in a validation error.

- `core.jobList` takes the members of `core.jobLanes` and a `state`: `scheduled`, `available`, `waiting`, `running` or `dead`. `core.jobExplanation` takes an `id` of 1 to 19 digits without a leading zero and an optional `namespace`.
- A `namespace` limits the read to that namespace. A `backendId` limits `core.jobStats` to the scopes of that backend and of its tenants, archived tenants included.
- `core.jobStats` answers the statistics of each queue and capability set with the namespace; `nextDueAt` is text or `null`.
- `core.jobLanes` asks each namespace for one lane more than `limit`, then orders the lanes by `due`, `running` and `queued`, each highest first, then by id and namespace.
- `core.jobList` asks each namespace for one job more than `limit`, in the state asked (`dead` when absent), and keeps the order of the namespaces. A job shows its ids and metadata, never its input, its principal or the actor of its cause.
- Both cut the list at `limit`. `truncated` is `true` when one more existed.

- Without `namespace`, the one namespace whose store holds the id, as a kept row or as a history row, is the job's. With `namespace`, that namespace is read.
- The explanation names one state: `scheduled`, `available`, `waiting`, `running`, `dead` or `gone`. A `detail` sentence says it in words.
- An `available` job names what holds it, the first that applies: `paused`, `revision`, `cap`, `rate`, `group`, else `slot`. The runtime does not judge the capability sets of the workers.
- `paused` holds when a pause covers the whole queue or the job's scope in this namespace. `revision` compares the job's revision with the highest revision of the ready processes that work and are alive: a process without a heartbeat for 30 seconds is presumed gone.
- A `dead` job answers the error of its history row, or "The history row of this dead letter was purged." when the row is gone.
- `gone` means the queue keeps no row and `job` is `null`. Its `outcome` is the history's: `succeeded`, `failed`, `dead` or `cancelled`. Without a history row it is `null` and the `detail` says so.

<!-- src: packages/core/src/core-module/actions/job-stats.ts:16-23, packages/core/src/core-module/actions/job-lanes.ts:14-21, packages/core/src/core-module/actions/job-list.ts:15-23, packages/core/src/core-module/actions/job-explanation.ts:15-21, packages/core/src/core-module/policies/job-stats/operators.ts:7-15, packages/core/src/runtime/answer-runtime-queries.ts:68-100, packages/core/src/runtime/job-queries.ts:2-7, packages/core/src/runtime/job-sources-of.ts:10-28, packages/core/src/runtime/queue-sources.ts:14-46, packages/core/src/runtime/answer-job-queries.ts:68-190, packages/core/src/control/backend-scope-ids.ts:6-14, packages/core/src/worker/job-stats-of.ts:5-19, packages/core/src/runtime/job-record-document-of.ts:6-47, packages/core/src/worker/resolve-job-reference.ts:24-52, packages/core/src/worker/explain-job.ts:7-13, packages/core/src/worker/explain-job.ts:22-60, packages/core/src/worker/explain-job.ts:74-104, packages/core/src/worker/queue-paused.ts:8-21, packages/core/src/runtime/job-explanation-document-of.ts:6-48, packages/core/src/jobs/job-explanation.ts:5-16, packages/testing/test/kernel/jobs-inspection.test.ts:127, packages/testing/test/kernel/jobs-inspection.test.ts:241, packages/testing/test/kernel/jobs-inspection-revision.test.ts:72, packages/testing/test/kernel/jobs-inspection-revision.test.ts:79, packages/testing/test/kernel/jobs-inspection-revision.test.ts:98, packages/testing/test/kernel/jobs-inspection-answers.test.ts:84, packages/testing/test/kernel/jobs-inspection-answers.test.ts:96, packages/testing/test/kernel/jobs-inspection-answers.test.ts:111, packages/testing/test/kernel/jobs-inspection-answers.test.ts:124, packages/testing/test/kernel/jobs-inspection-answers.test.ts:137 -->

- A job's `error` in the list is the error of its history row; the explanation of a `dead` job carries the same error.
- A timer job shows its `module` and its own `key`; a commands job shows its stored `key` as it is.
- The pause that `core.jobExplanation` reads is the one [Pause a queue](pause-a-queue.md) stores.

<!-- src: packages/core/src/runtime/job-record-document-of.ts:12-47, packages/core/src/runtime/answer-job-queries.ts:174-190, packages/testing/test/kernel/jobs-inspection.test.ts:144, packages/testing/test/kernel/jobs-inspection.test.ts:241, packages/testing/test/kernel/jobs-inspection-answers.test.ts:150 -->

## Settings and limits

- At most `200` characters in `queue` and in `namespace`; an `id` of at most 19 digits and at most 9223372036854775807.
- `core.jobLanes`: `20` lanes by default, `limit` from 1 to 1000.
- `core.jobList`: `100` jobs by default, `limit` from 1 to 1000; the `state` is `dead` by default.

<!-- src: packages/core/src/core-module/actions/job-lanes.ts:17-21, packages/core/src/core-module/actions/job-list.ts:18-23, packages/core/src/core-module/actions/job-explanation.ts:18-21, packages/core/src/runtime/answer-job-queries.ts:21-22, packages/core/src/runtime/answer-job-queries.ts:103, packages/core/src/runtime/answer-job-queries.ts:143, packages/core/src/storage/is-job-id.ts:1-6 -->

## Where to go next

- [Pause a queue](pause-a-queue.md): the pause that an explanation names.
- [Take and run a job batch](take-and-run-a-job-batch.md): how a worker takes the jobs that these queries list.
- [Inspect jobs](../../packages/data/docs/flows/inspect-jobs.md): how a store answers the lanes and the jobs.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
