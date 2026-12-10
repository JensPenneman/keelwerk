# Check an explain request

<!-- page: template=flow-page/1 head=a1eff492 -->

The command explain checks the arguments of the modes trace, decision and dry run before anything is sent.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Explain a decision](explain-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["The explain command has no --redecide"])
  S1{"No API version given?"}
  S2{"Trace without a reference?"}
  S3{"Something to explain is named?"}
  S4{"Command id and answer need dry run?"}
  S5{"Answers are effect=json?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: usage error exit 2"])
  E5(["E5: usage error exit 2"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5 err
  class E6 neutral
```

## Endings

| End | Result        | When                                                       | The caller receives                                       | Proved by                                                                                      |
| --- | ------------- | ---------------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| E1  | `usage error` | `--api-version` is given without `--redecide`.             | Exit 2.                                                   | [explain.test.ts](../../test/explain.test.ts): "usage mistakes are refused before any request" |
| E2  | `usage error` | `--trace` is given with an action reference.               | Exit 2.                                                   | [explain.test.ts](../../test/explain.test.ts): "usage mistakes are refused before any request" |
| E3  | `usage error` | No reference, no `--trace` and no `--redecide`.            | Exit 2 and a message that names the three ways.           | [explain.test.ts](../../test/explain.test.ts): "usage mistakes are refused before any request" |
| E4  | `usage error` | `--command-id` or `--answer` is given without `--dry-run`. | Exit 2.                                                   | [explain.test.ts](../../test/explain.test.ts): "usage mistakes are refused before any request" |
| E5  | `usage error` | An `--answer` has no `=`, or its value is not JSON.        | Exit 2 and the form `<effect>=<json>`.                    | none                                                                                           |
| E6  | `continues`   | The arguments fit.                                         | The request goes on with mode trace, decision or dry-run. | [explain.test.ts](../../test/explain.test.ts): "--trace prints the tree and sends only the id" |

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/test/explain.test.ts:1-288 -->

## Steps

- **S1** `--api-version` belongs to `--redecide`.
- **S2** `--trace <id>` takes an id, not an action reference.
- **S3** A reference, `--trace` or `--redecide` is needed.
- **S4** `--command-id` and `--answer` belong to `--dry-run`.
- **S5** Each `--answer` is `<effect>=<json>` and must hold valid JSON; the message names the effect.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

## Where to go next

- [Explain a decision](explain-a-decision.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
