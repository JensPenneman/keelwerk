# End an effect attempt

<!-- page: template=flow-page/1 head=a1eff492 -->

The end unit of an effect job records the attempt and either settles the effect or schedules a retry.

<!-- src: packages/core/src/executors/end-effect-attempt.ts:30-126 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an effect job](run-an-effect-job.md), [Perform an effect executor](perform-an-effect-executor.md).

This part follows [Perform an effect executor](perform-an-effect-executor.md). A throw of the end unit goes to [Settle after a failed end](settle-after-a-failed-end.md).

## Diagram

```mermaid
flowchart TD
  START(["An attempt result is ready"])
  S1["Open a unit and lock the effect row"]
  S2{"App has the effect entity?"}
  S3{"Effect still requested?"}
  S4{"Executor answered and output sealed?"}
  S5["Judge the error and the job outcome"]
  S6{"Job lease lost?"}
  S7{"Destination may have acted?"}
  S8{"Retry scheduled?"}
  E1(["E1: core.internal 500"])
  E2(["E2: succeeded"])
  E3(["E3: succeeded"])
  E4(["E4: core.job_lease_lost 503"])
  E5(["E5: failed"])
  E6(["E6: retry"])
  E7(["E7: failed"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1,E4,E5,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The app has no `core.effect` entity, or no effect type for the job. | No HTTP answer. The end unit throws and [Settle after a failed end](settle-after-a-failed-end.md) takes over. | none |
| E2 | `succeeded` | The effect row is already settled. | No HTTP answer. The attempt end is recorded and the job completes. | none |
| E3 | `succeeded` | The executor answered and its output is sealed within 64 KiB. | No HTTP answer. The effect settles `succeeded` with the sealed output and the job completes. | none |
| E4 | `core.job_lease_lost` | The job outcome cannot be judged because the lease is lost. | No HTTP answer. The unit throws 503 `core.job_lease_lost`. | none |
| E5 | `failed` | The destination acted, or the attempt timed out and no retry is scheduled. | No HTTP answer. The effect settles `abandoned` with `core.effect_outcome_unknown`; the job fails. | [end-effect-attempt.test.ts](../../packages/core/src/executors/end-effect-attempt.test.ts): "settles the effect abandoned with core.effect_outcome_unknown when an earlier attempt began" |
| E6 | `retry` | The failure may be tried again and the retry policy of the job allows another attempt. | No HTTP answer. The end is recorded with the closed error; the next attempt is scheduled. | none |
| E7 | `failed` | The failure is not retried, or the retries ran out. | No HTTP answer. The effect settles `failed` with the closed error; the job fails. | [end-effect-attempt.test.ts](../../packages/core/src/executors/end-effect-attempt.test.ts): "settles the effect failed with core.timeout on a first attempt" |

<!-- src: packages/core/src/executors/end-effect-attempt.ts:42-126, packages/core/src/executors/outcome-unknown.ts:12-20, packages/core/src/executors/sealed-output-of.ts:8-26, packages/core/src/worker/job-outcome-of-error.ts:12-52, packages/core/src/executors/end-effect-attempt.test.ts:80, packages/core/src/executors/end-effect-attempt.test.ts:85 -->

## Steps

- **S1** The quota view is fetched before the unit. The unit locks the row of the effect.
- **S2** The end needs the effect entity and the effect type of the job.
- **S3** A row that is not `requested` is settled already, for example by a deadline. The end is recorded and the job completes.
- **S4** A successful answer is sealed in a nested unit. Output over 64 KiB (65536 bytes) of canonical JSON fails with `core.effect_output_too_large`, judged like any failure and not counted as an action.
- **S5** The failure is reduced to a closed projection, with kind, code, `retryable`, `retryAfter` and no message. The job outcome is derived from that projection.
- **S6** An error whose code is `core.job_lease_lost` has no outcome: this worker does not own the job.
- **S7** A destination may have acted when the executor answered wrongly, or when the attempt timed out with no retry left. A timeout of an attempt that never ran, with no earlier attempt, is judged normally.
- **S8** An `unavailable` error may retry; a `rate_limited` or `conflict` error may retry when marked retryable. A job without a retry policy still retries, under the default exponential policy of three attempts from one second; a retry policy is not required. The wait is at least `retryAfter` seconds, and `giveUpAfter` ends the retries.

<!-- src: packages/core/src/executors/end-effect-attempt.ts:30-126, packages/core/src/executors/sealed-output-of.ts:8-26, packages/core/src/executors/judged-error.ts:11-19, packages/core/src/worker/job-outcome-of-error.ts:12-52 -->

## Settings and limits

- At most `65536` bytes of canonical JSON in the sealed output of an effect; a larger output fails with `core.effect_output_too_large`.
- The retry policy of the job, `retry` and its `giveUpAfter`, bounds the retries of an effect job.

<!-- src: packages/core/src/executors/sealed-output-of.ts:8, packages/core/src/errors/core-error-codes.ts:130-134, packages/core/src/worker/job-outcome-of-error.ts:12-52 -->

## Where to go next

- [Settle an effect](settle-an-effect.md): how the effect row gets its final status.
- [Seal the output of an effect](seal-the-output-of-an-effect.md): the sealing of the answer.
- [Settle after a failed end](settle-after-a-failed-end.md): a throw of the end unit.
- [Run an effect job](run-an-effect-job.md): the whole attempt.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
