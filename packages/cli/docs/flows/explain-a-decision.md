# Explain a decision

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer asks the deployment why a call is allowed or refused, what a dry run changes, or whether a recorded command decides the same.

<!-- src: packages/cli/src/commands/explain/explain.ts:1-60, packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/src/commands/explain/render-explanation.ts:1-120 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs explain"])
  S1{"Redecide asked?"}
  S2[["Check a redecide request"]]
  S3[["Check an explain request"]]
  S4{"Deployment accepts the call?"}
  S5["Print the explanation"]
  E1(["E1: passed through"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| S3
  S1 -->|"yes"| S2
  S2 --> S4
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 --> E2
  click S2 href "check-a-redecide-request.md"
  click S3 href "check-an-explain-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class S2,S3 link
```

Links in the diagram: [Check a redecide request](check-a-redecide-request.md), [Check an explain request](check-an-explain-request.md).

## Endings

| End | Result           | When                             | The caller receives              | Proved by                                                                                                                                                                                                                                                       |
| --- | ---------------- | -------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The deployment refuses the call. | The exit code of the error kind. | [explain.test.ts](../../test/explain.test.ts): "a server error ends the command with its exit code"                                                                                                                                                             |
| E2  | `ok`             | The deployment answers.          | Exit 0 and the explanation.      | [explain.test.ts](../../test/explain.test.ts): "a reference asks for the decision and prints the rules with their files"; [explain.test.ts](../../test/explain.test.ts): "--dry-run prints events with before-images, effects with ids and the decision record" |

<!-- src: packages/cli/src/commands/explain/explain.ts:1-60, packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/src/commands/explain/render-explanation.ts:1-120, packages/cli/test/explain.test.ts:1-288 -->

## Steps

- **S1** The mode is `redecide` with `--redecide <command id>`, `trace` with `--trace <id>`, `dry-run` with `--dry-run`, else `decision`.
- **S2** A redecide stands alone.
- **S3** The other modes take an action reference or a trace id, and their own flags.
- **S4** The action `core.explain` is sent; the backend and tenant come from the profile. `--input` is JSON text, `@file` or `-`.
- **S5** Text and table output render the rules with their files, or for a dry run the events, effects and decision record. `--output json` prints the answer as it came.

<!-- src: packages/cli/src/commands/explain/explain.ts:1-60, packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/src/commands/explain/render-explanation.ts:1-120 -->

## Settings and limits

- `--as`, `--roles`: flags that decide as another principal; `--answer <effect>=<json>`: flag, repeatable, answers an effect in a dry run.

<!-- src: packages/cli/src/commands/explain/explain.ts:1-60, packages/cli/src/commands/explain/build-explain-request.ts:1-107, packages/cli/src/commands/explain/render-explanation.ts:1-120 -->

## Where to go next

- [Check a redecide request](check-a-redecide-request.md): the redecide mode.
- [Check an explain request](check-an-explain-request.md): the other modes.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
