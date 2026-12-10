# Retry an unreachable request

<!-- page: template=flow-page/1 head=a1eff492 -->

A request that cannot reach the deployment is tried up to three times; any other failure ends it at once.

<!-- src: packages/cli/src/context/retry-unreachable.ts:6-38 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Load the surface](load-the-surface.md), [Send a request over a link](send-a-request-over-a-link.md).

## Diagram

```mermaid
flowchart TD
  START(["A request is sent"])
  S1["Run the attempt"]
  S2{"The attempt succeeds?"}
  S3{"The run is interrupted?"}
  S4{"The failure is cli.unreachable?"}
  S5{"Another attempt is left?"}
  S6["Sleep 200 ms times the attempt number"]
  E1(["E1: ok"])
  E2(["E2: interrupted exit 130"])
  E3(["E3: passed through"])
  E4(["E4: cli.unreachable exit 10"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> S1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4 err
```

## Endings

| End | Result            | When                                                      | The caller receives                                                              | Proved by                                                                                                           |
| --- | ----------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`              | An attempt succeeds, the first or a following one.        | The value of that attempt.                                                       | [retries.test.ts](../../test/retries.test.ts): "the command id is generated once and reused by every network retry" |
| E2  | `interrupted`     | An attempt fails and the interrupt signal is already set. | Exit 130 and "Interrupted."                                                      | [exit-codes.test.ts](../../test/exit-codes.test.ts): "an interrupt while a request is in flight ends with 130"      |
| E3  | `passed through`  | An attempt fails with any other failure.                  | That failure, unchanged, with no more tries.                                     | `packages/cli/src/context/retry-unreachable.ts:26-28`                                                               |
| E4  | `cli.unreachable` | The third attempt fails as unreachable.                   | Exit 10 and "The deployment is unreachable" with the reason of the last failure. | [retries.test.ts](../../test/retries.test.ts): "when every attempt fails the command ends unavailable (10)"         |

<!-- src: packages/cli/src/context/retry-unreachable.ts:13-38, packages/cli/src/context/is-unreachable.ts:4-10, packages/cli/src/exit-code-for.ts:28-37, packages/cli/test/retries.test.ts:27-50, packages/cli/test/exit-codes.test.ts:76, packages/cli/src/context/retry-unreachable.ts:21, packages/cli/src/context/retry-unreachable.ts:23-25, packages/cli/src/context/retry-unreachable.ts:35-37 -->

## Steps

- **S1** The attempt is one request. A call to an action keeps the same command id for every attempt, so the deployment sees one command.
- **S3** The check comes before the kind of the failure, so an interrupt is never retried.
- **S4** A failure is unreachable when it carries the code `cli.unreachable`: the network failed before an answer came.
- **S6** The sleep is 200 ms after the first attempt and 400 ms after the second.

<!-- src: packages/cli/src/context/retry-unreachable.ts:13-38, packages/cli/src/context/create-untyped-client.ts:39-54, packages/cli/test/retries.test.ts:27-36 -->

## Settings and limits

- At most 3 attempts per request.

<!-- src: packages/cli/src/context/retry-unreachable.ts:6-7 -->

## Where to go next

- [Send a request over a link](send-a-request-over-a-link.md): where `cli.unreachable` comes from.
- [Call an action](call-an-action.md): the command whose requests are retried.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
