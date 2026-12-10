# Run an invoked command in the unit

<!-- page: template=flow-page/1 head=a1eff492 -->

A command that a decision invokes runs in a savepoint of the decision's unit; a failure reaches the caller as a closed, declared or internal error.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:106-134, packages/core/src/effects/map-invoke-error.ts:31-80 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an invoke effect](run-an-invoke-effect.md).

This part follows [Run an invoke effect](run-an-invoke-effect.md). A savepoint is a mark inside the open unit that the unit rolls back to when the invoked command fails.

## Diagram

```mermaid
flowchart TD
  START(["An invoked command is cleared to run"])
  S1["Strip the marks of the outer run"]
  S2["Run the command in a savepoint"]
  S3{"The command failed?"}
  S4{"Adapter retry signal?"}
  S5{"A keelwerk error?"}
  S6{"Code named in the error map?"}
  E1(["E1: passed through"])
  E2(["E2: an error code"])
  E3(["E3: core.(kind)"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E5
  S3 -->|"yes"| S4
  S4 -->|"yes"| E1
  S4 -->|"no"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| E2
  S6 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E5 neutral
  class E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The failure is an adapter retry signal. | The same error, unchanged. The caller's unit repeats. | [map-invoke-error.test.ts](../../packages/core/src/effects/map-invoke-error.test.ts): "an adapter retry signal passes through as the same instance, for the caller unit to repeat" |
| E2 | an error code | The code of the failure is a key of the error map and the caller declares the mapped error. | The caller's declared error with its kind, message and `retryable`, and the original failure as `cause`. | [map-invoke-error.test.ts](../../packages/core/src/effects/map-invoke-error.test.ts): "a mapped code becomes the caller declared error with its kind, message and retryable" |
| E3 | `core.<kind>` | A keelwerk error that no map entry names, or a retry signal of a unique or version conflict. | The kind of the failure, its code when a core code (else `core.<kind>`), `retryable`, `retryAfter`, and the registered message. | [map-invoke-error.test.ts](../../packages/core/src/effects/map-invoke-error.test.ts): "an unmapped keelwerk error reaches the caller as the closed projection: kind, code, retryable, retryAfter and the registered message" |
| E4 | `core.internal` | The failure is no keelwerk error: a bug of the invoked command. | 500 with the registered message; the log line names the invoked action. | [map-invoke-error.test.ts](../../packages/core/src/effects/map-invoke-error.test.ts): "without a map the same projection applies, and a plain error becomes core.internal with a cause that names the action" |
| E5 | `continues` | The command commits in its savepoint. | No answer is sent here; the ids of the deferred effects it requested go back to the decision. | [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "a sync command of the same scope runs in the unit under the effect id" |

<!-- src: packages/core/src/effects/map-invoke-error.ts:47-80, packages/core/src/effects/run-invoke-effect.ts:131-134, packages/core/src/effects/map-invoke-error.test.ts:31, packages/core/src/effects/map-invoke-error.test.ts:50, packages/core/src/effects/map-invoke-error.test.ts:103, packages/core/src/effects/map-invoke-error.test.ts:169, packages/testing/test/kernel/kernel-effects.test.ts:36 -->

## Steps

- **S1** The nested run drops the client, the command id, the control path, the quota mark, the fingerprint fields and the replay mark of the outer run. The command has its own input and its own quota check.
- **S2** The command gets the command id derived from the effect id, one level more depth, and the event the reaction decided on (else the command) as its cause. A failure rolls the savepoint back and fails the unit.
- **S3** Only a failure leaves the nested run by an error.
- **S4** An adapter retry signal is never a failure of the invoked command: it makes the caller's unit repeat.
- **S5** A keelwerk error is judged by its code. Anything else is a bug and becomes `core.internal`.
- **S6** A unique conflict is never mapped, because it is a retry signal. A version conflict is not a retry signal, so the map maps it like any other keelwerk error when the caller names it; only its ifVersion marker is kept. The message and issue paths of the invoked command never pass on. Its details pass only for an error the caller names as itself and declares with a data schema, plus the kernel's retry markers.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:106-134, packages/core/src/effects/map-invoke-error.ts:31-80, packages/testing/test/kernel/invoke-internal-failure.test.ts:17 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/map-invoke-error.ts:47-80 -->

## Where to go next

- [Run an invoke effect](run-an-invoke-effect.md): the checks before the run.
- [Run a reaction chain](run-a-reaction-chain.md): inline reactions that invoke commands.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
