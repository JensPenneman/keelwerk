# List consumers

<!-- page: template=flow-page/1 head=b418c362 -->

An operator lists the consumers and their leases from the command line, or with `--parked` the parked streams.

<!-- src: packages/cli/src/commands/consumers/list.ts:10-48 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs consumers list"])
  S1{"No --tenant given?"}
  S2[["List consumers"]]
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
  click S2 href "../../../../docs/concepts/list-consumers.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S2 link
```

Links in the diagram: [List consumers](../../../../docs/concepts/list-consumers.md).

## Endings

| End | Result           | When                                                                         | The caller receives                                                                                                                | Proved by                                                                                                                                                                                                                |
| --- | ---------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error`    | `--tenant` is given.                                                         | Exit 2 and `--tenant does not apply to "consumers": it works on the deployment.` with a hint to use `call`. Nothing is sent.       | [consumers.test.ts](../../test/consumers.test.ts): "--tenant is refused for the consumers group: it works on the deployment"                                                                                             |
| E2  | `passed through` | The deployment refuses the action, such as for a caller that is no operator. | The exit code of the error kind.                                                                                                   | none                                                                                                                                                                                                                     |
| E3  | `ok`             | The deployment answers.                                                      | Exit 0 and the lease rows, or with `--parked` the parked streams, and the note "the list is cut at 1000 rows" when a list was cut. | [consumers.test.ts](../../test/consumers.test.ts): "consumers list sends core.consumerList and prints the consumers"; [consumers.test.ts](../../test/consumers.test.ts): "a cut list says so; a whole list says nothing" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:26-40, packages/cli/src/commands/consumers/list.ts:32-47, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/test/consumers.test.ts:44, packages/cli/test/consumers.test.ts:59, packages/cli/test/consumers.test.ts:115 -->

## Steps

- **S1** The group `consumers` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The action `core.consumerList` is sent with no input.
- **S3** The answer's `items` are printed, or its `parked` with `--parked`. When `truncated` is true, a note says that the list is cut at 1000 rows.
- **S4** A refusal ends the command with the exit code of its kind.

<!-- src: packages/cli/src/commands/consumers/list.ts:32-47, packages/cli/src/context/deployment-level-profile.ts:32-37, packages/cli/src/commands/operator/run-operator-action.ts:41-63 -->

## Settings and limits

- At most `1000` rows of each list.

<!-- src: packages/core/src/runtime/answer-consumer-list.ts:4, packages/cli/src/commands/consumers/list.ts:41 -->

## Where to go next

- [Unpark a stream](unpark-a-stream.md): replays a listed stream.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
