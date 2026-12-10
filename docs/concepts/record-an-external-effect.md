# Record an external effect

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision requests an effect that leaves the unit; keelwerk writes its `requested` record in the unit and, for an effect with an executor, the job a worker takes after the commit.

<!-- src: packages/core/src/effects/record-external-effect.ts:17-29, packages/core/src/effects/record-external-effect.ts:85-115 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns an external effect"])
  S1{"A module declares the effect type?"}
  S2{"Outside performer without runAt?"}
  S3{"Input fits the effect input shape?"}
  S4{"Continuation is a command of this module?"}
  S5{"With fits the continuation?"}
  S6["Write the requested record"]
  S7{"Performed outside the app?"}
  S8["Enqueue the deadline timer if any"]
  S9{"An executor is registered?"}
  S10["Enqueue the effect job"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.internal 500"])
  E7(["E7: continues"])
  E8(["E8: continues"])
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
  S6 --> S7
  S7 -->|"yes"| S8
  S7 -->|"no"| S9
  S8 --> E7
  S9 -->|"no"| E6
  S9 -->|"yes"| S10
  S10 --> E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7,E8 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | No module of the app declares the effect type. | 500: the effect "is not allowed here", no module declares it. The unit rolls back. | `packages/core/src/effects/record-external-effect.ts:36-39` |
| E2 | `core.validation` | The effect has an outside performer and `runAt` is set. | 422 with an issue on `runAt`: "Not available for an outside performer." | `packages/core/src/effects/record-external-effect.ts:40-45` |
| E3 | `core.validation` | The input does not fit the effect's input shape. | 422 with the issues of the shape. | `packages/core/src/effects/validate-effect-input.ts:21-23` |
| E4 | `core.request_not_allowed` | `continueWith` names no command, a command of another module, or has a `with` member that is personal or secret. | 500, with the reason. Nothing is written. | [record-external-effect.test.ts](../../packages/core/src/effects/record-external-effect.test.ts): "a continuation that is a command of another module is refused and writes nothing" |
| E5 | `core.validation` | `with` breaks the continuation's `outcomeWith` shape. | 422 with the issues. Nothing is written. | [record-external-effect.test.ts](../../packages/core/src/effects/record-external-effect.test.ts): "a with that breaks the outcomeWith shape is refused as validation and writes nothing" |
| E6 | `core.internal` | The effect names no executor, or the app registers none under that name. | 500: the effect "has no executor to perform it". The unit rolls back. | `packages/core/src/effects/record-external-effect.ts:92-95` |
| E7 | `continues` | The effect has an outside performer; the record and any deadline timer are written. | This flow sends no answer; the performer finds the record through the live subscription. | `packages/core/src/effects/record-external-effect.ts:86-91` |
| E8 | `continues` | The effect has an executor; the record and the effect job are written. | This flow sends no answer; a worker takes the job after the commit. | `packages/core/src/effects/record-external-effect.ts:96-115` |

<!-- src: packages/core/src/effects/record-external-effect.ts:36-45, packages/core/src/effects/validate-effect-input.ts:21-23, packages/core/src/effects/record-external-effect.ts:54-68, packages/core/src/effects/record-external-effect.ts:70-80, packages/core/src/effects/record-external-effect.ts:92-115, packages/core/src/effects/command-action-of.ts:16-22, packages/core/src/effects/record-external-effect.test.ts:65, packages/core/src/effects/record-external-effect.test.ts:74 -->

## Steps

- **S3** The secret members of the input are sealed as references and the personal members under their data subject's key.
- **S4** The continuation is the command that settles the effect. It belongs to the module whose decision requests the effect. Its `with` is stored in plaintext, so it holds no personal or secret member.
- **S5** A `with` that the continuation declares an `outcomeWith` shape for is checked against it.
- **S6** The `requested` row of the stream `core.effect/<id>` holds the input, the continuation, the key and the deadline. A key is stored as a digest bound to the module. A repeated decision requests the same id.
- **S8** The deadline timer commits with the record. The outside performer settles the effect before it fires.
- **S10** The job runs under the service principal of the effect's module, with `runAt` as its due time when set.

<!-- src: packages/core/src/effects/record-external-effect.ts:46-52, packages/core/src/effects/record-external-effect.ts:54-68, packages/core/src/effects/record-external-effect.ts:70-80, packages/core/src/effects/record-external-effect.ts:81-85, packages/core/src/effects/deadline-timer.ts:1-30, packages/core/src/effects/record-external-effect.ts:96-115 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/record-external-effect.ts:30-116 -->

## Where to go next

- [Run an effect job](run-an-effect-job.md): the worker takes the job and begins an attempt.
- [Run an effect deadline job](run-an-effect-deadline-job.md): the timer of an outside performer's deadline.
- [Settle an external effect](settle-an-external-effect.md): a decision settles an effect of its module.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
