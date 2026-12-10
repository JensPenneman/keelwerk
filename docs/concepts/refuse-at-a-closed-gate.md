# Refuse at a closed gate

<!-- page: template=flow-page/1 head=a1eff492 -->

A call to an action whose gate flag is not `true` is refused before the action's rules or code run.

<!-- src: packages/core/src/flags/closed-gate-refusal.ts:8-37, packages/core/src/flags/gate-open.ts:4-7 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Admit and check an action call](admit-and-check-an-action-call.md), [Check input and rights of a call](check-input-and-rights-of-a-call.md), [Answer a subscribe request](answer-a-subscribe-request.md).

A gate is a boolean flag that an action, or the module that owns it, names in `gate`. The gate is closed unless the call's [flag snapshot](build-a-flag-snapshot.md) reads exactly `true`.

## Diagram

```mermaid
flowchart TD
  START(["A call reaches a gated action"])
  S1[["Compile a flag and its gate"]]
  S2{"A gate names a declared flag?"}
  S3{"A kill switch gate is closed?"}
  S4{"Any other gate is closed?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.feature_suspended 503"])
  E3(["E3: core.feature_disabled 403"])
  E4(["E4: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  click S1 href "compile-a-flag-and-its-gate.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
  class S1 link
```

Links in the diagram: [Compile a flag and its gate](compile-a-flag-and-its-gate.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A gate of the action names a flag that its module does not declare. | 500 with code `core.internal`: the gate "names ... which is not a flag". | [compile-gate.test.ts](../../packages/core/src/flags/compile-gate.test.ts): "a gate that names no flag is an internal error" |
| E2 | `core.feature_suspended` | The flag of a kill switch gate does not read `true`, or the call has no snapshot. | 503 with code `core.feature_suspended`: "<action> is suspended." The error is retryable. | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "a kill-switch gate answers unavailable core.feature_suspended at admit" |
| E3 | `core.feature_disabled` | The flag of any other gate does not read `true`, or the call has no snapshot. | 403 with code `core.feature_disabled`: "<action> is not enabled." The error names the gate as a deny rule. | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "without the variable it answers forbidden core.feature_disabled with rule library.addFeaturedBook.gate"; [gated-invoke.test.ts](../../packages/testing/test/kernel/gated-invoke.test.ts): "(b) a command whose decision invokes the gated action is refused with forbidden core.feature_disabled and writes nothing" |
| E4 | `continues` | Every gate of the action reads `true`, or the action has no gate. | No answer is sent here; the call goes on to its next step. | [gated-invoke.test.ts](../../packages/testing/test/kernel/gated-invoke.test.ts): "(d) with the gate open the external call, the invoke effect and the inline reaction all run" |

<!-- src: packages/core/src/flags/compile-gate.ts:20-23, packages/core/src/flags/closed-gate-refusal.ts:14-37, packages/core/src/flags/gate-open.ts:5-7, packages/core/src/errors/core-error-codes.ts:69-71, packages/core/src/flags/compile-gate.test.ts:53, packages/testing/test/kernel/flags.test.ts:22, packages/testing/test/kernel/flags.test.ts:37, packages/testing/test/kernel/gated-invoke.test.ts:22, packages/testing/test/kernel/gated-invoke.test.ts:35 -->

## Steps

- **S1** The action's own gate is read first, then its module's. The rule ids are `<action>.gate` and `<module>.gate`. The module is the one that contributed the action, else the one that declares it.
- **S2** A gate name joins the module id as `<module>.<name>` and must be a declared flag.
- **S3** The kill switch check runs at `admit`, before the admission rules. It is also run again when an open stream revalidates, so a stream ends once its switch closes.
- **S4** The other gates run at `authorize`, before the rules. A command or reaction that invokes the action meets both checks, whatever principal it acts as, system included. A queued job takes a fresh snapshot when its worker runs it.

The first closed gate of the stage gives the refusal. Every path to the action answers with this one error.

<!-- src: packages/core/src/flags/compile-gate.ts:12-26, packages/core/src/flags/check-kill-switches.ts:5-13, packages/core/src/invoker/stages/admission-checks.ts:10-17, packages/core/src/invoker/stages/authorize.ts:29-32, packages/core/src/invoker/set-up-subscription.ts:179-182, packages/core/src/effects/authorize-invoke.ts:39-45, packages/testing/test/kernel/worker-flag-snapshot.test.ts:108 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/flags/closed-gate-refusal.ts:14-37 -->

## Where to go next

- [Compile a flag and its gate](compile-a-flag-and-its-gate.md): how a gate becomes a rule id, a key and a stage.
- [Build a flag snapshot](build-a-flag-snapshot.md): the snapshot a gate reads.
- [Admit and check an action call](admit-and-check-an-action-call.md): the admission checks that include the kill switch.
- [Check input and rights of a call](check-input-and-rights-of-a-call.md): the stage where the other gates run.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
