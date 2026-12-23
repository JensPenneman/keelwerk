# Discard a dead letter

<!-- page: template=flow-page/1 head=e96287e7 -->

An operator removes one dead job for good from the command line, and its own accepted receipt fails as discarded.

<!-- src: packages/cli/src/commands/jobs/discard.ts:8-39 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs jobs discard"])
  S1{"No --tenant given?"}
  S2[["Discard a dead letter"]]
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
  click S2 href "../../../../docs/concepts/discard-a-dead-letter.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S2 link
```

Links in the diagram: [Discard a dead letter](../../../../docs/concepts/discard-a-dead-letter.md).

## Endings

| End | Result           | When                                                                                                                                  | The caller receives                                                                                                     | Proved by                                                                                                                                                                                                                                                                 |
| --- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--tenant` is given.                                                                                                                  | Exit 2 and `--tenant does not apply to "jobs": it works on the deployment.` with a hint to use `call`. Nothing is sent. | [jobs-dead-letters.test.ts](../../test/jobs-dead-letters.test.ts): "--tenant is refused for jobs %s: it works on the deployment"                                                                                                                                          |
| E2  | `passed through` | The deployment refuses the action, such as for a caller that is no operator, or, without `--namespace`, for an id no namespace holds. | The exit code of the error kind.                                                                                        | none                                                                                                                                                                                                                                                                      |
| E3  | `ok`             | The deployment answers.                                                                                                               | Exit 0 and `discarded`: true when a dead job was removed, false when none matched, as for a second discard.             | [jobs-dead-letters.test.ts](../../test/jobs-dead-letters.test.ts): "jobs discard sends core.discardJob with the id and the namespace"; [jobs-dead-letters.test.ts](../../test/jobs-dead-letters.test.ts): "a dead letter is discarded and a second discard answers false" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:25-39, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/test/jobs-dead-letters.test.ts:46, packages/cli/test/jobs-dead-letters.test.ts:67, packages/cli/test/jobs-dead-letters.test.ts:98 -->

## Steps

- **S1** The group `jobs` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The action `core.discardJob` is sent with the job id, and with `namespace` from `--namespace` when it is given. Without the flag the member is left out and the deployment searches every namespace.
- **S3** The deployment's answer is printed; a refusal ends the command with the exit code of its kind.

<!-- src: packages/cli/src/commands/jobs/discard.ts:23-38, packages/cli/src/context/deployment-level-profile.ts:31-36, packages/cli/src/commands/operator/run-operator-action.ts:41-63, packages/cli/test/jobs-dead-letters.test.ts:60 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/jobs/discard.ts:23-38 -->

## Where to go next

- [Replay a dead letter](replay-a-dead-letter.md): puts a dead job back to work.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
