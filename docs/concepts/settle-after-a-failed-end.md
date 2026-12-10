# Settle after a failed end

<!-- page: template=flow-page/1 head=a1eff492 -->

When the end unit of an effect job throws after the executor ran, a fresh unit settles the effect or the job is retried.

<!-- src: packages/core/src/executors/settle-after-failed-end.ts:24-131 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an effect job](run-an-effect-job.md), [End an effect attempt](end-an-effect-attempt.md).

This part follows [End an effect attempt](end-an-effect-attempt.md). It keeps an effect from staying `requested` with an open attempt.

## Diagram

```mermaid
flowchart TD
  START(["The end unit threw"])
  S1{"Cause is a lost lease?"}
  S2["Open a fresh unit"]
  S3{"The fresh unit completes?"}
  S4{"Error is a lost lease?"}
  S5{"Executor answered and output sealed?"}
  S6{"Effect still requested?"}
  S7["Settle the effect succeeded"]
  S8["Judge the failure and record the end"]
  S9{"Job lease lost?"}
  S10{"Effect still requested?"}
  S11{"Retry scheduled, outcome known?"}
  S12["Settle the effect failed or abandoned"]
  E1(["E1: core.job_lease_lost 503"])
  E2(["E2: succeeded"])
  E3(["E3: succeeded"])
  E4(["E4: retry"])
  E5(["E5: failed"])
  E6(["E6: retry"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| S4
  S4 -->|"yes"| E1
  S4 -->|"no"| E6
  S3 -->|"yes"| S5
  S5 -->|"yes"| S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 --> E3
  S5 -->|"no"| S8
  S8 --> S9
  S9 -->|"yes"| E1
  S9 -->|"no"| S10
  S10 -->|"no"| E2
  S10 -->|"yes"| S11
  S11 -->|"yes"| E4
  S11 -->|"no"| S12
  S12 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.job_lease_lost` | The failure of the end unit is a lost lease, or the fresh unit finds or throws a lost lease. | No HTTP answer. The job rejects with 503 `core.job_lease_lost`, and the next taker of the job settles the effect. | none |
| E2 | `succeeded` | The effect row is missing or settled already. | No HTTP answer. The attempt end is recorded and the job completes. | none |
| E3 | `succeeded` | The executor answered, its output is sealed and the effect is still `requested`. | No HTTP answer. The effect settles `succeeded` with the sealed output and the job completes. | none |
| E4 | `retry` | The failure may be retried and the outcome of the destination is not unknown. | No HTTP answer. The end is recorded; the next attempt is scheduled with the closed error. | none |
| E5 | `failed` | No retry is scheduled, or the destination may have acted. | No HTTP answer. The effect settles `failed`, or `abandoned` with `core.effect_outcome_unknown`; the job fails. | [effect-timeouts.test.ts](../../packages/testing/test/kernel/effect-timeouts.test.ts): "with no retry left settles abandoned in a fresh unit when its end unit failed" |
| E6 | `retry` | The fresh unit fails with an error that is no lost lease. | No HTTP answer. The job is retried after the retry delay of the job, with the default exponential policy when it has none; 1000 ms is used only when that policy gives no further delay. | none |

<!-- src: packages/core/src/executors/settle-after-failed-end.ts:48-131, packages/core/src/executors/outcome-unknown.ts:12-20, packages/testing/test/kernel/effect-timeouts.test.ts:65 -->

## Steps

- **S1** A lost lease is rethrown: the job belongs to another worker.
- **S2** The unit is a fresh one, with a fresh quota view. It does not lock the row.
- **S3** Any error of the unit, a store error among them, leaves it without a result.
- **S4** A lost lease is rethrown. Any other error leads to a retry of the job.
- **S5** The answer of the executor is sealed again. A failure of the sealing is judged as a failed attempt.
- **S6** A row that is missing or not `requested` needs no settle.
- **S7** The effect settles `succeeded` and its continuation is handed over, as on the normal path.
- **S8** The failure is reduced to a closed projection, and an unknown outcome becomes `core.effect_outcome_unknown`. The attempt end is recorded with it.
- **S9** The job outcome is judged as on the normal path. A lost lease has no outcome.
- **S10** A settled row needs no settle: the job completes as succeeded.
- **S11** A failure that may be retried is retried when the outcome of the destination is known.
- **S12** Any other case settles the effect `abandoned` when the outcome is unknown, otherwise `failed`.

<!-- src: packages/core/src/executors/settle-after-failed-end.ts:41-131, packages/core/src/executors/outcome-unknown.ts:12-20 -->

## Settings and limits

- A retry after an unplanned error waits the delay of the job's retry policy, or of the default exponential policy when it has none; 1000 ms is used only when that policy gives no further delay.

<!-- src: packages/core/src/executors/settle-after-failed-end.ts:140-148 -->

## Where to go next

- [Settle an effect](settle-an-effect.md): how the effect row gets its final status.
- [End an effect attempt](end-an-effect-attempt.md): the normal end of an attempt.
- [Run an effect job](run-an-effect-job.md): the whole attempt.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
