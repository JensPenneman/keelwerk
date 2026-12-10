# Check a redecide request

<!-- page: template=flow-page/1 head=a1eff492 -->

The command explain refuses flags that cannot go with --redecide, before anything is sent.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Explain a decision](explain-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["The explain command has --redecide"])
  S1{"No action reference is given?"}
  S2{"No trace or dry run?"}
  S3{"No as, roles, command id or answer?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 err
  class E4 neutral
```

## Endings

| End | Result        | When                                                                        | The caller receives                     | Proved by                                                                                                                                                                  |
| --- | ------------- | --------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | An action reference is given with `--redecide`.                             | Exit 2.                                 | [explain-redecide.test.ts](../../test/explain-redecide.test.ts): "--redecide with a reference is a usage error"                                                            |
| E2  | `usage error` | `--trace` or `--dry-run` is given with `--redecide`.                        | Exit 2.                                 | [explain-redecide.test.ts](../../test/explain-redecide.test.ts): "--redecide with --as, --roles, --command-id or --answer is a usage error, as with --trace and --dry-run" |
| E3  | `usage error` | `--as`, `--roles`, `--command-id` or `--answer` is given with `--redecide`. | Exit 2.                                 | [explain-redecide.test.ts](../../test/explain-redecide.test.ts): "--redecide with --as, --roles, --command-id or --answer is a usage error, as with --trace and --dry-run" |
| E4  | `continues`   | The flags fit.                                                              | The request goes on with mode redecide. | [explain.test.ts](../../test/explain.test.ts): "explain --redecide sends mode redecide with the command id"                                                                |

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/test/explain-redecide.test.ts:1-90, packages/cli/test/explain.test.ts:1-288 -->

## Steps

- **S1** `--redecide` takes the id of a recorded command.
- **S2** The modes exclude each other.
- **S3** A redecide may carry `--input` and `--api-version`.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/explain/build-explain-request.ts:1-107 -->

## Where to go next

- [Explain a decision](explain-a-decision.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
