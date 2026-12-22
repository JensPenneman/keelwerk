# Inspect the queues

<!-- page: template=flow-page/1 head=8f8e01b0 -->

An operator reads the statistics, the busiest lanes and the jobs of the queues from the command line, or asks why one job waits.

<!-- src: packages/cli/src/commands/jobs/stats.ts:8-37, packages/cli/src/commands/jobs/lanes.ts:11-47, packages/cli/src/commands/jobs/list.ts:11-56, packages/cli/src/commands/jobs/explain.ts:8-35 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator inspects the queues"])
  S1{"No --tenant given?"}
  S2{"Valid --limit, if given?"}
  S3[["Inspect the queues"]]
  S4{"Deployment accepts the call?"}
  S5{"Answer is a cut list?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: passed through"])
  E4(["E4: ok exit 0"])
  E5(["E5: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| E5
  click S3 href "../../../../docs/concepts/inspect-the-queues.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E5 ok
  class E1,E2,E3 err
  class S3 link
```

Links in the diagram: [Inspect the queues](../../../../docs/concepts/inspect-the-queues.md).

## Endings

| End | Result           | When                                                                                             | The caller receives                                                                           | Proved by                                                                                                                                                                                                                                                                                                                                                          |
| --- | ---------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error`    | `--tenant` is given.                                                                             | Exit 2, a message that `jobs` works on the deployment, and a hint. Nothing is sent.           | [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "--tenant exits 2: the jobs work on the deployment"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs %s --tenant exits 2 and sends nothing"                                                                                                                                                |
| E2  | `usage error`    | `--limit` of `jobs lanes` or `jobs list` is not a whole number from 1.                           | Exit 2 and "error: --limit is a whole number from 1." Nothing is sent.                        | [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs list --limit %s exits 2 and sends nothing"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs lanes --limit 0 exits 2 and sends nothing"                                                                                                                                               |
| E3  | `passed through` | The deployment refuses the query, such as for a caller that is no operator.                      | The exit code of the error kind.                                                              | `packages/cli/src/commands/operator/run-operator-action.ts:47`; `packages/cli/src/routes/handle-failure.ts:20`                                                                                                                                                                                                                                                     |
| E4  | `ok`             | `jobs lanes` or `jobs list` get an answer that says `truncated`: more rows exist than the limit. | Exit 0, the rows on standard output, and "the list is cut at <limit> rows" on standard error. | [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs lanes sends core.jobLanes with its limit and notes a cut list"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs list sends its filters"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "a cut answer without --limit notes the default cut: 20 lanes, 100 jobs"           |
| E5  | `ok`             | The list is whole, or the command is `jobs stats` or `jobs explain`.                             | Exit 0 and the rows or the document; a table shows `namespace` next to `id`.                  | [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs stats sends core.jobStats with its flags and prints the items"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs explain sends the id and the namespace and prints the document"; [jobs-inspect.test.ts](../../test/jobs-inspect.test.ts): "jobs lanes sends its queue and namespace" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:25-39, packages/cli/src/commands/jobs/job-limit-of.ts:4-11, packages/cli/src/routes/handle-failure.ts:13-22, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/src/commands/jobs/lanes.ts:35-42, packages/cli/src/commands/jobs/list.ts:44-51, packages/cli/src/output/create-output-writer.ts:59-61, packages/cli/test/jobs-inspect.test.ts:34, packages/cli/test/jobs-inspect.test.ts:60, packages/cli/test/jobs-inspect.test.ts:70, packages/cli/test/jobs-inspect.test.ts:99, packages/cli/test/jobs-inspect.test.ts:109, packages/cli/test/jobs-inspect.test.ts:136, packages/cli/test/jobs-inspect.test.ts:152, packages/cli/test/jobs-inspect.test.ts:159, packages/cli/test/jobs-inspect.test.ts:170, packages/cli/test/jobs-inspect.test.ts:177, packages/cli/test/jobs-inspect.test.ts:184, packages/cli/test/jobs-inspect.test.ts:194, packages/cli/test/jobs-inspect.test.ts:229 -->

## Steps

- **S1** The group `jobs` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The `--limit` of `jobs lanes` and `jobs list` is read as text and must be a whole number from 1; the other two commands have no `--limit`.
- **S3** The action is sent with the flags that are given: `core.jobStats` with `queue`, `namespace` and `backendId` from `--backend`; `core.jobLanes` with `queue`, `namespace` and `limit`.
- **S4** The deployment's answer is read; a refusal ends the command with the exit code of its kind.
- **S5** `jobs stats`, `jobs lanes` and `jobs list` print the `items` of the answer. `jobs explain` prints the document.

- `core.jobList` takes the same flags and `--state`, and `core.jobExplanation` takes the `id` argument and `namespace`. Without `--namespace` the id must be held by one namespace.
- `jobs list` shows the dead letters unless `--state` names `scheduled`, `available`, `waiting` or `running`.
- A job is named by its `id` and its `namespace`: copy both columns to `jobs explain`.
- No output shows the input of a job.

<!-- src: packages/cli/src/commands/jobs/stats.ts:23-37, packages/cli/src/commands/jobs/lanes.ts:26-46, packages/cli/src/commands/jobs/list.ts:17-55, packages/cli/src/commands/jobs/explain.ts:14-34, packages/cli/src/commands/jobs/job-limit-of.ts:4-11, packages/cli/src/context/deployment-level-profile.ts:31-36, packages/cli/src/commands/operator/run-operator-action.ts:41-63 -->

## Settings and limits

- `--limit` of `jobs lanes`: 20 rows by default, at most 1000.
- `--limit` of `jobs list`: 100 rows by default, at most 1000.

<!-- src: packages/cli/src/commands/jobs/lanes.ts:23, packages/cli/src/commands/jobs/list.ts:31, packages/core/src/core-module/actions/job-lanes.ts:20, packages/core/src/core-module/actions/job-list.ts:22, packages/core/src/runtime/answer-job-queries.ts:21-22 -->

## Where to go next

- [Pause a queue](pause-a-queue.md): stops the takes that an explanation names as `paused`.
- [Resume a queue](resume-a-queue.md): removes the pause.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
