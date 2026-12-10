# Check an invoke effect

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision or an inline reaction asks by value for another command to run; keelwerk checks the name, the scope level and the input first.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:34-44, packages/core/src/effects/command-action-of.ts:13-24, packages/core/src/effects/check-effect-scope.ts:16-37 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run an invoke effect](run-an-invoke-effect.md).

This part opens [Run an invoke effect](run-an-invoke-effect.md). It continues on [Authorize an invoke effect](authorize-an-invoke-effect.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision invokes a command"])
  S1{"Names a command, not an erasure?"}
  S2{"Command level reachable from this unit?"}
  S3{"System principal crosses no scope?"}
  S4{"Input fits the command's schema?"}
  S5[["Authorize an invoke effect"]]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.validation 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
  click S5 href "authorize-an-invoke-effect.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
  class S5 link
```

Links in the diagram: [Authorize an invoke effect](authorize-an-invoke-effect.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The name is no command of the app, or it is the erasure command. | 500 with a message that names the invoke and the reason. The decision fails. | [erasure-never-an-effect.test.ts](../../packages/core/src/effects/erasure-never-an-effect.test.ts): "an invoke effect never names core.eraseSubject"; [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "a command of a level this unit cannot reach, an unknown command and a prepare command are refused" |
| E2 | `core.request_not_allowed` | The command's level is not reachable from the level of this unit. | 500 with the two levels in the message. | [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "a command of a level this unit cannot reach, an unknown command and a prepare command are refused" |
| E3 | `core.request_not_allowed` | A system principal reaches a backend command from a tenant unit. | 500: a system principal does not cross scopes. | [check-effect-scope.test.ts](../../packages/core/src/effects/check-effect-scope.test.ts): "a system principal is refused for backend" |
| E4 | `core.validation` | The input does not fit the command's input schema. | 422 with one issue per schema issue, each carrying its path and message, under the message: "The input of "<action>" is not valid." | [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "an invoke with an input the command rejects is a validation error" |
| E5 | `continues` | The name, the level and the input all pass. | No answer is sent here; the effect goes on to [Authorize an invoke effect](authorize-an-invoke-effect.md). | none |

<!-- src: packages/core/src/effects/command-action-of.ts:13-24, packages/core/src/effects/check-effect-scope.ts:16-37, packages/core/src/effects/validate-effect-input.ts:11-24, packages/core/src/interpreter/refuse-request.ts:9-15, packages/core/src/effects/erasure-never-an-effect.test.ts:48, packages/testing/test/kernel/kernel-effects.test.ts:136, packages/core/src/effects/check-effect-scope.test.ts:52, packages/testing/test/kernel/kernel-effects.test.ts:167 -->

## Steps

- **S1** The effect names a command by its action id. An id that is no command of the app, or is the erasure command, is refused.
- **S2** The check reads the level of the command and the level of the unit. A command is reached from its own level, and a backend command from its tenants.
- **S3** A backend command called from a tenant unit runs in the tenant's own backend unit. The system principal of `as: system(reason)` does not make that crossing.
- **S4** The input is checked against the command's input schema. The value the schema produces, defaults filled, is the input the command gets.
- **S5** The rights check follows on the next page.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:40-44, packages/core/src/effects/command-action-of.ts:13-24, packages/core/src/effects/check-effect-scope.ts:7-37, packages/core/src/effects/validate-effect-input.ts:6-24 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/check-effect-scope.ts:16-37 -->

## Where to go next

- [Authorize an invoke effect](authorize-an-invoke-effect.md): the rights check of the invoked command.
- [Run an invoke effect](run-an-invoke-effect.md): the run or the queueing of the command.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
