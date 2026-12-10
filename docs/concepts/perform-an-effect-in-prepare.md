# Perform an effect in prepare

<!-- page: template=flow-page/1 head=a1eff492 -->

When `prepare` asks to perform an effect, the effect runs outside any unit with a stored record, and its outcome returns to `prepare` as a value.

<!-- src: packages/core/src/write-path/perform-inline.ts:37-60, packages/core/src/write-path/begin-inline-effect.ts:50-179, packages/core/src/write-path/run-prepare.ts:32-48 -->

Reached from: [Run a command](run-a-command.md).

An effect is an outside side effect that a decision asks for by value. An inline effect runs at once, during `prepare`, and its executor performs it.

## Diagram

```mermaid
flowchart TD
  START(["prepare asks to perform an effect"])
  S1{"Effect type known to the app?"}
  S2{"Effect has an inline executor?"}
  S3{"Effect has no queue or timing members?"}
  S4{"Row of this effect exists?"}
  S5{"Row is of the same request?"}
  S6{"Row has settled?"}
  S7{"Finished receipt of this command id?"}
  S8{"Admitted on a receipt only?"}
  S9["Write requested record, attempt, guard job"]
  S10["Run the executor outside any unit"]
  S11["Write the settled record"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.idempotency_mismatch 422"])
  E3(["E3: core.command_in_progress 409"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S7
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E3
  S7 -->|"yes"| E2
  S7 -->|"no"| S8
  S8 -->|"yes"| E3
  S8 -->|"no"| S9
  S9 --> S10
  S10 --> S11
  S11 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The effect type is unknown, an outside performer performs it, its executor is missing or not inline, or it sets `continueWith`, `with`, `key`, `runAt` or `deadline`. | 500 with details naming the effect and the reason. Nothing is stored. | [inline-effects.test.ts](../../packages/testing/test/kernel/inline-effects.test.ts): "an effect whose executor is not inline, an outside performer and an effect with continueWith are refused with core.request_not_allowed and nothing is stored" |
| E2 | `core.idempotency_mismatch` | The row is of another effect type, command id, principal or input, or a finished receipt of the command id exists for a new effect. | 422: "The command id was used with a different request." | [inline-effects-edges.test.ts](../../packages/testing/test/kernel/inline-effects-edges.test.ts): "another principal with the same command id is refused before its prepare is answered or its executor runs"; [inline-effects-receipts.test.ts](../../packages/testing/test/kernel/inline-effects-receipts.test.ts): "a finished command refuses an effect its first run did not perform, whatever a secret member says" |
| E3 | `core.command_in_progress` | The row is still `requested`, the begin unit conflicts, or a run admitted on a receipt finds none. | 409, retryable. | [inline-effects-no-receipt.test.ts](../../packages/testing/test/kernel/inline-effects-no-receipt.test.ts): "an action with no timeoutMs has no bound: still in progress an hour later" |
| E4 | `continues` | The row has settled, or the executor ran and the settled record is written. | No answer is sent. `prepare` gets the outcome as a value; an executor failure is an answer, not an error. | [inline-effects.test.ts](../../packages/testing/test/kernel/inline-effects.test.ts): "an executor error is answered as a value and settles failed without a retry"; [inline-effects.test.ts](../../packages/testing/test/kernel/inline-effects.test.ts): "a retry with the same command id answers the recorded outcome and runs the executor once" |

<!-- src: packages/core/src/write-path/perform-inline.ts:37-60, packages/core/src/write-path/begin-inline-effect.ts:55-72, packages/core/src/write-path/begin-inline-effect.ts:100-112, packages/core/src/write-path/begin-inline-effect.ts:171-178, packages/core/src/write-path/answer-inline-row.ts:23-26, packages/core/src/write-path/answer-inline-row.ts:44-65, packages/testing/test/kernel/inline-effects.test.ts:212, packages/testing/test/kernel/inline-effects-edges.test.ts:198, packages/testing/test/kernel/inline-effects-receipts.test.ts:27, packages/testing/test/kernel/inline-effects-no-receipt.test.ts:111, packages/testing/test/kernel/inline-effects.test.ts:154, packages/testing/test/kernel/inline-effects.test.ts:184 -->

## Steps

- **S1** `runPrepare` numbers each `perform` with `inlineEffectId`, then `performInline` looks the effect up in the registry. An unknown type is refused.
- **S2** The effect needs an executor that is declared inline. An effect with an outside performer is refused.
- **S3** An inline effect has no `continueWith`, `with`, `key`, `runAt` or `deadline`: its outcome is the answer.
- **S4** One read-write unit of the scope looks for the effect's row, by the effect id.
- **S5** `answerInlineRow` checks the row in order: same effect type, command id and principal, inside the receipt window; the actor of an anonymous caller; the receipt; the input.
- **S6** A settled row answers its outcome. A `requested` row means a run may be alive.
- **S7** With no row, an unexpired `completed` or `failed` receipt of the command id refuses a new effect before anything is sealed.
- **S8** A run admitted on its receipt starts nothing when the receipt is gone, and the retry takes the full path.
- **S9** One unit writes the `requested` record, the start record of attempt 1 and a guard job that settles a run that was cut. A signal that aborts meanwhile rolls it all back.
- **S10** The executor runs outside any unit. `prepare` never goes on under an aborted signal.
- **S11** A second unit writes the `settled` record: `succeeded`, `failed`, or `abandoned` with `core.effect_outcome_unknown` when the result is unknown. There is no retry.

<!-- src: packages/core/src/write-path/run-prepare.ts:32-48, packages/core/src/write-path/perform-inline.ts:38-66, packages/core/src/write-path/begin-inline-effect.ts:63-178, packages/core/src/write-path/answer-inline-row.ts:28-65, packages/core/src/write-path/settle-inline-effect.ts:30-142 -->

## Settings and limits

- An inline executor runs for at most its `timeout`, default `10s`.
- The guard job runs `60` seconds after that timeout, and settles a run that was cut.

<!-- src: packages/core/src/executors/inline-timeout-ms.ts:6-8, packages/core/src/write-path/inline-guard-grace-ms.ts:2, packages/core/src/write-path/begin-inline-effect.ts:141-155 -->

## Where to go next

- [Run a command](run-a-command.md): the runner that calls `prepare`.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the receipt an inline effect compares.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
