# Show API usage

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator lists how often callers used each API version and action, to decide what can be retired.

<!-- src: packages/cli/src/commands/surface/usage.ts:1-42 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs surface usage"])
  S1{"Deployment accepts the call?"}
  S2["Print the totals"]
  E1(["E1: passed through"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result           | When                               | The caller receives              | Proved by                                                                                                                           |
| --- | ---------------- | ---------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The deployment refuses the action. | The exit code of the error kind. | none                                                                                                                                |
| E2  | `ok`             | The action succeeds.               | Exit 0 and the usage rows.       | [surface-usage.test.ts](../../test/surface-usage.test.ts): "surface usage sends core.apiUsage with its flags and prints the totals" |

<!-- src: packages/cli/src/commands/surface/usage.ts:1-42, packages/cli/test/surface-usage.test.ts:1-79 -->

## Steps

- **S1** The action `core.apiUsage` is sent with the flags `--since`, `--until`, `--backend`, `--api-version` and `--item`.
- **S2** When the answer is cut, a note says the list is cut at 1000 rows; the cap is set by core.

<!-- src: packages/cli/src/commands/surface/usage.ts:1-42 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/surface/usage.ts:1-42 -->

## Where to go next

- [Retire an API version](retire-an-api-version.md): ends a version.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
