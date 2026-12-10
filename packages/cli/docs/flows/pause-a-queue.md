# Pause a queue

<!-- page: template=flow-page/1 head=9b7523a9 -->

An operator pauses a queue from the command line, with a reason, so workers take nothing from it.

<!-- src: packages/cli/src/commands/jobs/pause.ts:11-51 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs jobs pause"])
  S1{"No --tenant given?"}
  S2{"--reason given?"}
  S3[["Pause a queue"]]
  S4{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: passed through"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  click S3 href "../../../../docs/concepts/pause-a-queue.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S3 link
```

Links in the diagram: [Pause a queue](../../../../docs/concepts/pause-a-queue.md).

## Endings

| End | Result           | When                                                                                                 | The caller receives                                                                                                     | Proved by                                                                                                                                                                                                                                                                        |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--tenant` is given.                                                                                 | Exit 2 and `--tenant does not apply to "jobs": it works on the deployment.` with a hint to use `call`. Nothing is sent. | [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "--tenant is refused for the jobs group: it works on the deployment"                                                                                                                                                      |
| E2  | `usage error`    | `--reason` is missing or blank.                                                                      | Exit 2 and "--reason is required: say why." Nothing is sent.                                                            | [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "jobs pause without --reason exits 2 and sends nothing"                                                                                                                                                                   |
| E3  | `passed through` | The deployment refuses the action, such as for a caller that is no operator or an unknown namespace. | The exit code of the error kind.                                                                                        | none                                                                                                                                                                                                                                                                             |
| E4  | `ok`             | The pause is stored.                                                                                 | Exit 0 and the pause: `queue`, `namespace`, `scopeId`, `pausedBy`, `reason` and `pausedAt`.                             | [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "a pause is stored and a resume removes it, answering resumed true then false"; [jobs-pauses.test.ts](../../test/jobs-pauses.test.ts): "jobs pause leaves out the namespace and the scope id when their flags are absent" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:25-39, packages/cli/src/commands/jobs/pause.ts:40-43, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/test/jobs-pauses.test.ts:54, packages/cli/test/jobs-pauses.test.ts:75, packages/cli/test/jobs-pauses.test.ts:83, packages/cli/test/jobs-pauses.test.ts:111 -->

## Steps

- **S1** The group `jobs` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The flag `--reason` is required; the queue name is the one argument.
- **S3** The action `core.pauseQueue` is sent with `queue` and `reason`, and with `namespace` from `--namespace` and `scopeId` from `--scope` when they are given.
- **S4** The deployment's answer is printed; a refusal ends the command with the exit code of its kind.

<!-- src: packages/cli/src/commands/jobs/pause.ts:27-50, packages/cli/src/context/deployment-level-profile.ts:31-36, packages/cli/src/commands/operator/run-operator-action.ts:41-63 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/jobs/pause.ts:27-50 -->

## Where to go next

- [Resume a queue](resume-a-queue.md): removes the pause.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
