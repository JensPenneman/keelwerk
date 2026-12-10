# Run an effect job

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker takes the job of an effect and drives one attempt: begin, run the executor outside any unit, then end, retry or settle.

<!-- src: packages/core/src/executors/run-effect-job.ts:21-110, packages/core/src/worker/run-job.ts:68-84 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

An effect is an outside side effect that a decision asks for by value. An executor is the code that performs it. An effect job is the queued work that calls the executor.

## Diagram

```mermaid
flowchart TD
  START(["A worker takes an effect job"])
  S1["Find the executor and read its settings"]
  S2[["Begin an effect attempt"]]
  S3{"Attempt began?"}
  S4[["Perform an effect executor"]]
  S5{"Failed, job aborted, not a timeout?"}
  S6{"Executor never called?"}
  S7["Close the unrun start record"]
  S8[["End an effect attempt"]]
  S9{"End unit failed?"}
  S10[["Settle after a failed end"]]
  E1(["E1: continues"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S7 --> E2
  S6 -->|"no"| E3
  S5 -->|"no"| S8
  S8 --> S9
  S9 -->|"yes"| S10
  S10 --> E4
  S9 -->|"no"| E5
  click S2 href "begin-an-effect-attempt.md"
  click S4 href "perform-an-effect-executor.md"
  click S8 href "end-an-effect-attempt.md"
  click S10 href "settle-after-a-failed-end.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5 neutral
  class S2,S4,S8,S10 link
```

Links in the diagram: [Begin an effect attempt](begin-an-effect-attempt.md), [Perform an effect executor](perform-an-effect-executor.md), [End an effect attempt](end-an-effect-attempt.md), [Settle after a failed end](settle-after-a-failed-end.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The begin unit settled or completed the job, so the executor does not run. | No HTTP answer. The outcome of the job is the one the begin page gives. | none |
| E2 | `passed through` | The worker stops or aborts the job before the executor is called, and the abort is no timeout. | No HTTP answer. The start record is closed with the closed error, and the job rejects with the abort reason. | [run-effect-job.test.ts](../../packages/core/src/executors/run-effect-job.test.ts): "before the executor ran is closed, then rejects with the signal reason" |
| E3 | `passed through` | The worker stops or aborts the job after the executor was called, and the abort is no timeout. | No HTTP answer. The start record stays open and the job rejects with the abort reason. | [run-effect-job.test.ts](../../packages/core/src/executors/run-effect-job.test.ts): "while the executor ran is not closed: its start record stays open" |
| E4 | `continues` | The end unit throws. | No HTTP answer. A fresh unit settles the effect, or the job is retried so its next taker settles it. A lost lease is rethrown as `core.job_lease_lost`. | [effect-timeouts.test.ts](../../packages/testing/test/kernel/effect-timeouts.test.ts): "with no retry left settles abandoned in a fresh unit when its end unit failed" |
| E5 | `continues` | The attempt ends without a throw, after a success or a failure. | No HTTP answer. The end page gives the job outcome. A failure is logged as a warning with its code. | none |

<!-- src: packages/core/src/executors/run-effect-job.ts:63-68, packages/core/src/executors/run-effect-job.ts:84-90, packages/core/src/executors/run-effect-job.ts:91-106, packages/core/src/executors/run-effect-job.test.ts:74, packages/core/src/executors/run-effect-job.test.ts:82, packages/testing/test/kernel/effect-timeouts.test.ts:65 -->

## Steps

- **S1** A job whose run holds no executor is left to the other runners. The job gets a fresh request id. The settings of the effect's module are read; a failure of that read is kept and settles the effect failed inside the begin unit, which still commits.
- **S2** The begin unit decides whether the executor may run, and opens the input.
- **S3** Only a begin that returns `run` goes on. Any other begin already completed the job.
- **S4** The executor runs outside any unit, so no database lock is held while it works.
- **S5** An abort of the job that is not a timeout stops the attempt. A timeout counts as a failure of the attempt like any other.
- **S6** A result marked `unrun` means the executor was never called.
- **S7** The start record gets an end record with the closed error. The next taker runs the effect again. A failure of this write is logged with its code and swallowed.
- **S8** The end unit records the end of the attempt and settles the effect or retries the job.
- **S9** The end unit throws for a store error, a lost lease or a missing entity. The failure is logged as a warning with its code.
- **S10** The executor has run, so the effect is settled in a fresh unit or the job is retried. A lost lease is rethrown at once.

<!-- src: packages/core/src/executors/run-effect-job.ts:32-62, packages/core/src/executors/run-effect-job.ts:63-110, packages/core/src/executors/close-unrun-attempt.ts:17-37, packages/core/src/executors/close-unrun-attempt.test.ts:68, packages/core/src/executors/close-unrun-attempt.test.ts:106 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/executors/run-effect-job.ts:32-110 -->

## Where to go next

- [Begin an effect attempt](begin-an-effect-attempt.md): the begin unit and its checks.
- [Perform an effect executor](perform-an-effect-executor.md): the executor call.
- [End an effect attempt](end-an-effect-attempt.md): record, retry or settle.
- [Settle after a failed end](settle-after-a-failed-end.md): the fresh unit after an end failure.
- [Run an effect deadline job](run-an-effect-deadline-job.md): the other job of an effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
