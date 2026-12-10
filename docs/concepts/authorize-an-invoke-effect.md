# Authorize an invoke effect

<!-- page: template=flow-page/1 head=a1eff492 -->

The command that a decision invokes meets the same gates and rules as an outside call, with the principal the decision acts as.

<!-- src: packages/core/src/effects/authorize-invoke.ts:30-60, packages/core/src/effects/run-invoke-effect.ts:45-62 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Check an invoke effect](check-an-invoke-effect.md), [Run an invoke effect](run-an-invoke-effect.md).

This part follows [Check an invoke effect](check-an-invoke-effect.md). It continues on [Run an invoke effect](run-an-invoke-effect.md).

## Diagram

```mermaid
flowchart TD
  START(["An invoke effect passed its checks"])
  S1{"Flag gate suspends the command?"}
  S2{"Flag gate disables the command?"}
  S3{"Module acts on its own actions only?"}
  S4{"Principal is the system principal?"}
  S5{"Rules allow the principal?"}
  S6{"Principal anonymous, action not public?"}
  E1(["E1: core.feature_suspended 503"])
  E2(["E2: core.feature_disabled 403"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  E6(["E6: core.unauthenticated 401"])
  E7(["E7: core.forbidden 403"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4,E5 neutral
  class E1,E2,E3,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.feature_suspended` | A flag gate at the admit stage is closed for the command. | 503: "<action>" is suspended. | none |
| E2 | `core.feature_disabled` | A flag gate at the authorize stage is closed for the command. | 403: "<action>" is not enabled. The decision fails and writes nothing. | [gated-invoke.test.ts](../../packages/testing/test/kernel/gated-invoke.test.ts): "(b) a command whose decision invokes the gated action is refused with forbidden core.feature_disabled and writes nothing" |
| E3 | `core.forbidden` | The principal is the service principal of the command's own module, and another module's code invokes it. | 403: only the code of the module acts as its system principal on its own actions. | none |
| E4 | `continues` | The principal is the system principal of `as: system(reason)`. | No answer is sent here; the rules are not asked. The effect goes on to [Run an invoke effect](run-an-invoke-effect.md). | none |
| E5 | `continues` | The rules allow the principal to call the command. | No answer is sent here; the effect goes on to [Run an invoke effect](run-an-invoke-effect.md). | [gated-invoke.test.ts](../../packages/testing/test/kernel/gated-invoke.test.ts): "(d) with the gate open the external call, the invoke effect and the inline reaction all run" |
| E6 | `core.unauthenticated` | The rules deny, the principal is anonymous and the action is not public. | 401: "Sign in to do this." | none |
| E7 | `core.forbidden` | The rules deny, and the principal is not an anonymous caller of a non-public action. | 403 with the denying rules and the reason. | [authorize-invoke.test.ts](../../packages/core/src/effects/authorize-invoke.test.ts): "a nested invoke without a transport meets the deny bound to X" |

<!-- src: packages/core/src/flags/closed-gate-refusal.ts:14-37, packages/core/src/effects/authorize-invoke.ts:39-60, packages/core/src/effects/check-service-caller.ts:11-23, packages/testing/test/kernel/gated-invoke.test.ts:22, packages/testing/test/kernel/gated-invoke.test.ts:34, packages/core/src/effects/authorize-invoke.test.ts:51 -->

## Steps

- **S1** The gates of the command are read from the flag snapshot of the invocation that returned the effect. A closed gate at the admit stage suspends the command.
- **S2** A closed gate at the authorize stage names the denying rule. A gate closes the command on every path, the system principal included.
- **S3** A module's service principal, `<module>.system`, acts on its own module's actions only for that module's own code.
- **S4** `as: system(reason)` passes the rules. The reason goes to the log with the command id of the decision.
- **S5** Any other principal meets the rules, the rules bound to transports among them. The transport is the one the outer call came through.
- **S6** An anonymous caller of an action that is not public gets `core.unauthenticated`. Any other denial is `core.forbidden`.

After E4 or E5 the command runs or is queued on [Run an invoke effect](run-an-invoke-effect.md).

<!-- src: packages/core/src/effects/authorize-invoke.ts:30-60, packages/core/src/effects/run-invoke-effect.ts:56-62, packages/core/src/effects/check-service-caller.ts:11-23, packages/core/src/flags/closed-gate-refusal.ts:14-37 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/authorize-invoke.ts:39-60 -->

## Where to go next

- [Run an invoke effect](run-an-invoke-effect.md): the run or the queueing of the command.
- [Check an invoke effect](check-an-invoke-effect.md): the checks before the rights.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
