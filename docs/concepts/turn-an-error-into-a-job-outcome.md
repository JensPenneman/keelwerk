# Turn an error into a job outcome

<!-- page: template=flow-page/1 head=96f8a7c9 -->

A failed job attempt is reduced to a closed error, then judged: it ends with no outcome, `retry`, `dead` or `failed`. One attempt is not judged. When the command answers the recorded failure of the job's own receipt, the job ends `failed` with that error at once. An attempt's error whose code has no `core.` prefix and that the action does not declare comes back as `core.internal` when the invoker meets it, and is judged like any other error.

<!-- src: packages/core/src/worker/job-outcome-of-error.ts:31-56, packages/core/src/worker/command-job-error.ts:12-20, packages/core/src/worker/kernel-job-error.ts:12-25, packages/core/src/worker/run-action-job.ts:170-176, packages/core/src/invoker/map-unknown-error.ts:12-27 -->

Reached from: [Take and run a job batch](take-and-run-a-job-batch.md).

An outcome is how an attempt ends: `succeeded`, `retry`, `failed` or `dead`. An error code with a kind says what went wrong.

## Diagram

```mermaid
flowchart TD
  START(["A job attempt fails with an error"])
  S1["Project the error for storage"]
  S2["Make any other error internal"]
  S3{"Own receipt's failure answered again?"}
  S4{"Error is a lost lease?"}
  S5{"Kind allows a retry?"}
  S6{"Policy has an attempt left?"}
  S7{"Time to give up passed?"}
  S8{"Job names a dead letter?"}
  E1(["E1: core.job_lease_lost"])
  E2(["E2: retry"])
  E3(["E3: dead"])
  E4(["E4: failed"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| E4
  S3 -->|"no"| S4
  S4 -->|"yes"| E1
  S4 -->|"no"| S5
  S5 -->|"no"| S8
  S5 -->|"yes"| S6
  S6 -->|"no"| S8
  S6 -->|"yes"| S7
  S7 -->|"yes"| S8
  S7 -->|"no"| E2
  S8 -->|"yes"| E3
  S8 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.job_lease_lost` | The error is the lost-lease error: the worker has lost its lease on the job. A recorded lost-lease failure of the job's own receipt, answered again by the command, is not this ending: the job ends `failed` (S3). | No HTTP answer. No outcome is returned, so nothing is completed and the attempt changes nothing. | [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "a lost lease completes nothing"; [dead-job-failed-receipt.test.ts](../../packages/testing/test/kernel/dead-job-failed-receipt.test.ts): "a dead job whose receipt was stored failed by the old rule with the lost-lease error: its replay ends it failed with that error at once and runs nothing" |
| E2 | `retry` | The kind allows a retry, an attempt remains and `giveUpAfter` has not passed. | No HTTP answer. The next attempt is scheduled at the greater of the jittered delay and the error's `retryAfter`. | [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "%s is retried inside the policy bound"; [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "retryAfter raises the time of the next attempt" |
| E3 | `dead` | The job ends and names a `deadLetter`. | No HTTP answer. The job keeps its input in the state `dead`; its history keeps the public form of the error. | [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "a job with a deadLetter ends dead, one without ends failed" |
| E4 | `failed` | The job ends and names no `deadLetter`. The recorded failure of the job's own receipt, answered again by the command, also ends it here, with or without a `deadLetter`. | No HTTP answer. Its history keeps the public form of the error. | [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "%s gives up at once"; [job-outcome-of-error.test.ts](../../packages/core/src/worker/job-outcome-of-error.test.ts): "a passed giveUpAfter gives up although attempts remain"; [dead-job-failed-receipt.test.ts](../../packages/testing/test/kernel/dead-job-failed-receipt.test.ts): "a dead job whose receipt was stored failed by the old rule with a retryable error: its replay ends it failed with that error at once and runs nothing" |

<!-- src: packages/core/src/worker/job-outcome-of-error.ts:36-56, packages/core/src/worker/job-lease-lost.ts:8-13, packages/core/src/worker/job-outcome-of-error.test.ts:41, packages/core/src/worker/job-outcome-of-error.test.ts:66, packages/core/src/worker/job-outcome-of-error.test.ts:70, packages/core/src/worker/job-outcome-of-error.test.ts:87, packages/core/src/worker/job-outcome-of-error.test.ts:97, packages/core/src/worker/job-outcome-of-error.test.ts:108, packages/core/src/worker/run-action-job.ts:170-176, packages/testing/test/kernel/dead-job-failed-receipt.test.ts:62 -->

## Steps

- **S1** What reaches storage is a closed projection: kind, a core code or a code the module declares (else `core.<kind>`), the retry flags, and a fixed message. A command says `The command failed with <code>.`; a timer, schedule or hook names its subject.
- **S2** An error that is no keelwerk error becomes `internal`, and what is stored is only the title `Internal server error.`, with no details, issues or rules; the original message is not stored.
- **S3** The recorded failure of the job's own receipt, answered again by the command, is not judged. The job ends `failed` with that error at once, also when its code is `core.job_lease_lost` (see [Take and run a job batch](take-and-run-a-job-batch.md), S11). This holds for a core code and for one the action declares; a recorded code the module no longer declares is projected again as `core.<kind>`.
- **S4** `jobLeaseLost` is `unavailable`, not retryable. It aborts the attempt and fails the completion unit, so a worker that lost its lease completes nothing.
- **S5** `unavailable` retries. `rate_limited` and `conflict` retry only when the error says `retryable`. Every other kind gives up at once.
- **S6** `retryDelay` answers no delay once the attempt count reaches the limit. A job with no policy has 3 attempts, two retries.
- **S7** `giveUpAfter`, counted from the job's creation, ends the retries by time; it leaves the count open when `limit` is absent.
- **S8** A job with a `deadLetter` ends `dead`; one without ends `failed` and keeps only its history. A job whose leases were lost too often ends `dead` with kind `unavailable`, code `core.job_lease_lost`.

<!-- src: packages/core/src/worker/command-job-error.ts:12-20, packages/core/src/worker/kernel-job-error.ts:12-25, packages/core/src/worker/job-outcome-of-error.ts:12-22, packages/core/src/worker/job-outcome-of-error.ts:36-56, packages/core/src/worker/job-lease-lost.ts:8-13, packages/core/src/worker/retry-delay.ts:15-32, packages/core/src/worker/settle-job-attempt.ts:21-53, packages/core/src/worker/lost-lease-wire-error.ts:8-14, packages/core/src/worker/settle-exhausted-job.ts:6-19, packages/core/src/worker/run-action-job.ts:170-176 -->

## Settings and limits

- `retry.limit`: attempts of a job, default `3`; open when only `giveUpAfter` bounds the retries.
- `retry.maxDelay`: the longest delay of a series, default `10m`; exponential delays double from `1` second, explicit delays repeat the last.
- Every delay is drawn with full jitter, uniformly from `0` to the delay.
- `retry.giveUpAfter`: a duration from the job's creation after which no retry is scheduled.

<!-- src: packages/core/src/jobs/default-job-retry.ts:2-5, packages/core/src/worker/retry-delay.ts:9-32, packages/core/src/worker/job-outcome-of-error.ts:46-52 -->

## Where to go next

- [Take and run a job batch](take-and-run-a-job-batch.md): where the attempt runs and its outcome is completed.
- [Run a command](run-a-command.md): the command whose failure a job stores.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
