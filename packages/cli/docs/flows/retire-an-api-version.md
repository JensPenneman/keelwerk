# Retire an API version

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator retires an API version of an app on the deployment, so callers that name it are refused.

<!-- src: packages/cli/src/commands/surface/retire.ts:1-34 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs surface retire"])
  S1{"App is given?"}
  S2{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: passed through"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result           | When                               | The caller receives                           | Proved by                                                                                                                    |
| --- | ---------------- | ---------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--app` is missing.                | Exit 2 and "--app is required: name the app." | [surface-usage.test.ts](../../test/surface-usage.test.ts): "surface retire without --app exits 2"                            |
| E2  | `passed through` | The deployment refuses the action. | The exit code of the error kind.              | none                                                                                                                         |
| E3  | `ok`             | The version is retired.            | Exit 0 and the answer.                        | [surface-usage.test.ts](../../test/surface-usage.test.ts): "surface retire sends core.retireApiVersion with app and version" |

<!-- src: packages/cli/src/commands/surface/retire.ts:1-34, packages/cli/test/surface-usage.test.ts:1-79 -->

## Steps

- **S1** The flag `--app` is required.
- **S2** The action `core.retireApiVersion` is sent with app and version; the CLI does not check the version format.

<!-- src: packages/cli/src/commands/surface/retire.ts:1-34, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/surface/retire.ts:1-34, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Where to go next

- [Show API usage](show-api-usage.md): shows which versions callers still use.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
