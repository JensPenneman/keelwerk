# Resume a queue

<!-- page: template=flow-page/1 head=9b7523a9 -->

An operator removes the pause of one queue from the command line, so workers take from it again.

<!-- src: packages/cli/src/commands/jobs/resume.ts:8-43 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs jobs resume"])
  S1{"No --tenant given?"}
  S2[["Resume a queue"]]
  S3{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: passed through"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  click S2 href "../../../../docs/concepts/resume-a-queue.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S2 link
```

Links in the diagram: [Resume a queue](../../../../docs/concepts/resume-a-queue.md).

## Endings

| End | Result           | When                                                                         | The caller receives                                                                                                     | Proved by                                                                                                                                                                                                                                                                         |
| --- | ---------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--tenant` is given.                                                         | Exit 2 and `--tenant does not apply to "jobs": it works on the deployment.` with a hint to use `call`. Nothing is sent. | [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "--tenant is refused for the jobs group: it works on the deployment"                                                                                                                                                       |
| E2  | `passed through` | The deployment refuses the action, such as for a caller that is no operator. | The exit code of the error kind.                                                                                        | none                                                                                                                                                                                                                                                                              |
| E3  | `ok`             | The deployment answers.                                                      | Exit 0 and `resumed`: true when a pause was removed, false when none matched.                                           | [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "jobs resume sends core.resumeQueue with the queue, the namespace and the scope id"; [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "a pause is stored and a resume removes it, answering resumed true then false" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:25-39, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/test/jobs-pauses.test.ts:61, packages/cli/test/jobs-pauses.test.ts:83, packages/cli/test/jobs-pauses.test.ts:111 -->

## Steps

- **S1** The group `jobs` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The action `core.resumeQueue` is sent with `queue`, and with `namespace` from `--namespace` and `scopeId` from `--scope` when they are given. The flags name the pause to remove.
- **S3** The deployment's answer is printed; a refusal ends the command with the exit code of its kind.

<!-- src: packages/cli/src/commands/jobs/resume.ts:25-43, packages/cli/src/context/deployment-level-profile.ts:31-36, packages/cli/src/commands/operator/run-operator-action.ts:41-63 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/jobs/resume.ts:25-43 -->

## Where to go next

- [Pause a queue](pause-a-queue.md): stores a pause.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
