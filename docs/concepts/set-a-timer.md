# Set a timer

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision sets a keyed timer; keelwerk writes a job that runs a command of the same scope at the due time, under the module's service principal.

<!-- src: packages/core/src/effects/run-timer-effects.ts:19-31, packages/core/src/effects/run-timer-effects.ts:52-81 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns a setTimer effect"])
  S1{"Names a command, not an erasure?"}
  S2{"Command is of this unit's scope?"}
  S3{"Input fits the command schema?"}
  S4{"Names at or after?"}
  S5{"After is a valid duration?"}
  S6{"Job input can be sealed?"}
  S7["Write the keyed job, replacing the old"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: core.request_not_allowed 500"])
  E7(["E7: continues"])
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
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The action is no command of the app, or it is `core.eraseSubject`. | 500: the timer of the module "is not allowed here", never its key. The unit rolls back. | [erasure-never-an-effect.test.ts](../../packages/core/src/effects/erasure-never-an-effect.test.ts): "a timer never names core.eraseSubject"; [run-timer-effects.test.ts](../../packages/core/src/effects/run-timer-effects.test.ts): "a refused setTimer names its module and never its key" |
| E2 | `core.request_not_allowed` | The command belongs to another scope level, or a backend command is named from a tenant. | 500: "a timer does not cross scopes; enqueue the backend command with runAt and key". | [check-timer-scope.test.ts](../../packages/core/src/effects/check-timer-scope.test.ts): "a timer of a backend command from a tenant unit is refused for a user and a service principal" |
| E3 | `core.validation` | The input does not fit the command's input schema. | 422 with the issues, naming the module and never the key. | [run-timer-effects.test.ts](../../packages/core/src/effects/run-timer-effects.test.ts): "a setTimer whose input is not valid names its module and never its key" |
| E4 | `core.request_not_allowed` | The effect names neither `at` nor `after`. | 500: "it names neither `at` nor `after`". | `packages/core/src/effects/run-timer-effects.ts:43-48` |
| E5 | `core.malformed_request` | `after` is neither a short form like `45s` nor an ISO 8601 duration. | 400: the text is not a duration, with the accepted forms. | [effect-helpers.test.ts](../../packages/core/src/effects/effect-helpers.test.ts): "refuses text that is no duration" |
| E6 | `core.request_not_allowed` | The input holds a credential or personal value that a generated write would store unsealed, or the command is a module's `config.set`. | 500 naming the action and, for a generated write, the member path, never a value. | `packages/core/src/effects/generated-job-refusal.ts:48-81` |
| E7 | `continues` | Every check passes. | This flow sends no answer; the timer job commits with the unit. | `packages/core/src/effects/run-timer-effects.ts:52-81` |

<!-- src: packages/core/src/effects/command-action-of.ts:16-22, packages/core/src/effects/check-timer-scope.ts:21-26, packages/core/src/effects/check-effect-scope.ts:24-34, packages/core/src/effects/run-timer-effects.ts:35-48, packages/core/src/effects/duration-ms.ts:10-24, packages/core/src/effects/generated-job-refusal.ts:48-81, packages/core/src/effects/erasure-never-an-effect.test.ts:59, packages/core/src/effects/run-timer-effects.test.ts:49, packages/core/src/effects/run-timer-effects.test.ts:61, packages/core/src/effects/check-timer-scope.test.ts:15, packages/core/src/effects/effect-helpers.test.ts:27 -->

## Steps

- **S1** `core.eraseSubject` is never a target of a timer.
- **S2** A timer fires in the scope that set it, so a timer never reaches a command of another scope. Delayed work across scopes is an enqueue with `runAt` and `key`.
- **S3** The input is checked and its defaults are filled when the timer is set.
- **S4** `at` is an instant; `after` is a duration from now, so the due time is `at` or now plus `after`.
- **S6** Secret members are sealed under value keys and personal members under the data key of the subject they name. A subject erased before the timer is due ends the timer without running it.
- **S7** The job goes in the `timers` queue under the key `<module>:<digest of the key>`. A timer with the same key is replaced. It runs under `<module>.system` and the kernel command id of the effect.

<!-- src: packages/core/src/effects/command-action-of.ts:19-22, packages/core/src/effects/check-timer-scope.ts:9-14, packages/core/src/effects/run-timer-effects.ts:37-51, packages/core/src/effects/seal-job-input.ts:30-36, packages/core/src/effects/run-timer-effects.ts:52-81, packages/core/src/effects/timer-key.ts:9-11 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/run-timer-effects.ts:19-81 -->

## Where to go next

- [Cancel a timer](cancel-a-timer.md): remove a timer by its key.
- [Enqueue a command job](enqueue-a-command-job.md): delayed work that crosses scopes.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
