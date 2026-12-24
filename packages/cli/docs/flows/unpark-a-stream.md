# Unpark a stream

<!-- page: template=flow-page/1 head=b418c362 -->

An operator replays one parked stream from the command line, named by its consumer, stream type, stream id, namespace and scope.

<!-- src: packages/cli/src/commands/consumers/unpark.ts:11-63 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs consumers unpark"])
  S1{"No --tenant given?"}
  S2{"--namespace and --scope given?"}
  S3[["Unpark a stream"]]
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
  click S3 href "../../../../docs/concepts/unpark-a-stream.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S3 link
```

Links in the diagram: [Unpark a stream](../../../../docs/concepts/unpark-a-stream.md).

## Endings

| End | Result           | When                                                                                                                                                                               | The caller receives                                                                                                          | Proved by                                                                                                                                                |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--tenant` is given.                                                                                                                                                               | Exit 2 and `--tenant does not apply to "consumers": it works on the deployment.` with a hint to use `call`. Nothing is sent. | [consumers.test.ts](../../test/consumers.test.ts): "--tenant is refused for the consumers group: it works on the deployment"                             |
| E2  | `usage error`    | `--namespace` or `--scope` is missing.                                                                                                                                             | Exit 2 and "--namespace is required: copy it from consumers list --parked." or the same for `--scope`. Nothing is sent.      | [consumers.test.ts](../../test/consumers.test.ts): "consumers unpark without %s exits 2 and sends nothing"                                               |
| E3  | `passed through` | The deployment refuses the action, such as for a caller that is no operator, a process that runs no runner of the consumer (not_found) or none that holds its lease (unavailable). | The exit code of the error kind.                                                                                             | none                                                                                                                                                     |
| E4  | `ok`             | The stream is replayed or was not parked.                                                                                                                                          | Exit 0 and `replayedFrom`.                                                                                                   | [consumers.test.ts](../../test/consumers.test.ts): "consumers unpark sends core.unparkStream with the consumer, the stream, the namespace and the scope" |

<!-- src: packages/cli/src/context/deployment-level-profile.ts:26-40, packages/cli/src/commands/consumers/unpark.ts:41-62, packages/cli/src/commands/operator/run-operator-action.ts:33-63, packages/cli/test/consumers.test.ts:70, packages/cli/test/consumers.test.ts:100, packages/cli/test/consumers.test.ts:115 -->

## Steps

- **S1** The group `consumers` works on the deployment, so a `--tenant` flag is refused before the command runs.
- **S2** The three arguments are the consumer, the stream type and the stream id. The flags `--namespace` and `--scope` are required.
- **S3** The action `core.unparkStream` is sent with `consumer`, `namespace`, `scopeId` from `--scope`, `streamType` and `streamId`.
- **S4** The deployment's answer is printed. A refusal ends the command with the exit code of its kind.
- The process the profile reaches answers. It replays only when it runs the consumer and holds its lease.

<!-- src: packages/cli/src/commands/consumers/unpark.ts:19-24, packages/cli/src/commands/consumers/unpark.ts:32-62, packages/cli/src/context/deployment-level-profile.ts:32-37, packages/cli/src/commands/operator/run-operator-action.ts:41-63 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/consumers/unpark.ts:26-62 -->

## Where to go next

- [List consumers](list-consumers.md): lists the parked streams and their values.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
