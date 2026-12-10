# Begin an effect attempt

<!-- page: template=flow-page/1 head=a1eff492 -->

The begin unit of an effect job checks the effect row and the earlier attempts, and decides whether the executor may run.

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:49-112 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an effect job](run-an-effect-job.md).

This part follows [Run an effect job](run-an-effect-job.md). It continues on [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md).

## Diagram

```mermaid
flowchart TD
  START(["An effect job needs an attempt"])
  S1["Lock the effect row in a unit"]
  S2{"Effect entity in the app?"}
  S3{"Effect row found?"}
  S4{"Effect still requested?"}
  S5{"An earlier attempt started, not ended?"}
  S6{"Executor and effect type known?"}
  S7{"Settings read without error?"}
  S8[["Open the input of an effect attempt"]]
  E1(["E1: core.internal 500"])
  E2(["E2: failed"])
  E3(["E3: succeeded"])
  E4(["E4: failed"])
  E5(["E5: failed"])
  E6(["E6: failed"])
  E7(["E7: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> E7
  click S8 href "open-the-input-of-an-effect-attempt.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E3 ok
  class E1,E2,E4,E5,E6 err
  class S8 link
```

Links in the diagram: [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The app has no `core.effect` entity. | No HTTP answer. The begin rejects with a `core.internal` error and the unit rolls back. | none |
| E2 | `failed` | The effect row is gone. | No HTTP answer. The job fails with `core.internal`, and its history keeps the closed error. | none |
| E3 | `succeeded` | The effect row has a status other than `requested`: it is settled already. | No HTTP answer. The job completes and the executor does not run. | none |
| E4 | `failed` | An earlier attempt has a start record and no end record. | No HTTP answer. The effect settles `abandoned` with `core.effect_outcome_unknown`, and the job fails. | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "a take that started and never ended settles the effect abandoned, though an earlier take of the number ended" |
| E5 | `failed` | The build holds no executor or no effect type for the job. | No HTTP answer. The effect settles `failed` with `core.internal`: "No executor performs this effect." | none |
| E6 | `failed` | Reading the settings of the effect's module failed. | No HTTP answer. The effect settles `failed` with the closed projection of that error. | none |
| E7 | `continues` | Every check passes. | No HTTP answer. The attempt goes on to [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md). | [begin-effect-attempt.test.ts](../../packages/core/src/executors/begin-effect-attempt.test.ts): "a take that ended leaves the attempt to run again" |

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:65-112, packages/core/src/executors/abandon-on-lost-lease.ts:14-28, packages/core/src/executors/begin-effect-attempt.test.ts:115, packages/core/src/executors/begin-effect-attempt.test.ts:125 -->

## Steps

- **S1** The unit reads the row of the effect under a lock. An erasure that settles the effect commits first or waits for this unit.
- **S2** The effect entity is part of the core module, so a missing entity means the app is not built as keelwerk expects.
- **S3** A missing row means the effect was removed. The job fails with an error that says the effect is gone.
- **S4** A settled row ends the job at once as succeeded: a second settle is recognised by the status.
- **S5** Each start record of an attempt that has no end record is an attempt that may have reached the outside. The effect settles `abandoned`, because the destination may have acted.
- **S6** An effect whose executor or type the build lacks fails with an internal error. The continuation still runs when the build holds the command.
- **S7** The settings of the effect's module are read before the unit. Their error settles the effect `failed`, and the executor never runs.
- **S8** The input is opened next.

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:65-112, packages/core/src/executors/begin-effect-attempt.ts:88-105, packages/core/src/executors/settle-effect.ts:99-112 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/executors/begin-effect-attempt.ts:49-112 -->

## Where to go next

- [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md): the sealed input and the start record.
- [Settle an effect](settle-an-effect.md): how the effect row gets its final status.
- [Run an effect job](run-an-effect-job.md): the whole attempt.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
