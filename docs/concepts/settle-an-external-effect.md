# Settle an external effect

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision settles an external effect of its own module; keelwerk writes the settled record in the decision's unit and cancels the deadline timer.

<!-- src: packages/core/src/effects/settle-external.ts:39-55, packages/core/src/effects/settle-external.ts:126-153 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns a settle effect"])
  S1{"A where names its effect type?"}
  S2{"Row is this module's and matches?"}
  S3{"Effect has an outside performer?"}
  S4{"Status is still requested?"}
  S5{"Outcome is valid and fits the output?"}
  S6[["Settle an effect"]]
  S7{"The settled record was written?"}
  S8["Cancel the deadline timer"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.conflict 409"])
  E5(["E5: core.validation 422"])
  E6(["E6: continues"])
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
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E6
  click S6 href "settle-an-effect.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
  class S6 link
```

Links in the diagram: [Settle an effect](settle-an-effect.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The settle has a `where` but names no effect type, or filters by a member that is not plaintext. | 500, with the member named, never a value. Nothing is read. | `packages/core/src/effects/settle-external.ts:70-79` |
| E2 | `core.not_found` | The id is unknown, the effect is another module's or another type, or `where` does not match its input. | 404: "The effect ... is not one of module ...'s." The same answer for each, so an id is never confirmed. | [settle-external.test.ts](../../packages/core/src/effects/settle-external.test.ts): "a settle of another module's effect is refused as an unknown id, and locks nothing"; [settle-external.test.ts](../../packages/core/src/effects/settle-external.test.ts): "a settle tied to another effect type is refused as an unknown id, and locks nothing" |
| E3 | `core.request_not_allowed` | An executor performs the effect. | 500: "an executor performs this effect". | `packages/core/src/effects/settle-external.ts:102-104` |
| E4 | `core.conflict` | The effect is settled already, or another settle or the deadline timer won the race. | 409: "The effect is already settled." | `packages/core/src/effects/settle-external.ts:105`; `packages/core/src/effects/settle-external.ts:150` |
| E5 | `core.validation` | The outcome is neither `{ ok: true, value }` nor `{ ok: false, error: { code } }`, or the value breaks the effect's output shape. | 422 with an issue on `outcome`, or the issues of the output shape. | `packages/core/src/effects/settle-external.ts:106-125` |
| E6 | `continues` | The settled record is written and the deadline timer, if any, is cancelled. | This flow sends no answer; the record and the continuation commit with the unit. | [settle-external.test.ts](../../packages/core/src/effects/settle-external.test.ts): "the causation carries the lineage of the decision that settles" |

<!-- src: packages/core/src/effects/settle-external.ts:63-79, packages/core/src/effects/settle-external.ts:60-61, packages/core/src/effects/settle-external.ts:86-101, packages/core/src/effects/settle-external.ts:102-125, packages/core/src/effects/settle-external.ts:150-153, packages/core/src/effects/settle-external.test.ts:75, packages/core/src/effects/settle-external.test.ts:121, packages/core/src/effects/settle-external.test.ts:130 -->

## Steps

- **S1** A `where` filters the effect by plain members of its stored input. It is normalised before the row is read, so a refusal looks the same for a real id and an unknown one.
- **S2** The row is read without a lock. Its module, type and input never change after `requested`, so a refused call waits on no row.
- **S4** The status is decided under the row's lock, so the settle and the deadline timer cannot both win.
- **S5** A success stores the checked output; a secret in it keeps only a reference. A failure stores its code and kind, never its message.
- **S6** The settled record, the continuation and the destruction of the input secrets follow the steps of the linked page.
- **S8** The timer under the effect's deadline key is cancelled in the same unit.

<!-- src: packages/core/src/effects/settle-external.ts:69-82, packages/core/src/effects/settle-external.ts:83-86, packages/core/src/effects/settle-external.ts:39-55, packages/core/src/effects/settle-external.ts:126-153 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/settle-external.ts:56-154 -->

## Where to go next

- [Settle an effect](settle-an-effect.md): the settled record, the continuation and the secrets.
- [Record an external effect](record-an-external-effect.md): how the effect was requested.
- [Run an effect deadline job](run-an-effect-deadline-job.md): the timer that settles an effect nobody settled.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
