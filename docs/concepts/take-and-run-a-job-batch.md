# Take and run a job batch

<!-- page: template=flow-page/1 head=96f8a7c9 -->

A worker's fetcher takes a batch of due jobs for its free slots and runs each as an attempt that ends `succeeded`, `retry`, `failed` or `dead`.

<!-- src: packages/core/src/worker/queue-fetcher.ts:73-355, packages/core/src/worker/take-batch.ts:14-27, packages/core/src/worker/worker-slots.ts:13-28 -->

Reached from: [Accept an asynchronous command](accept-an-asynchronous-command.md), [Check source readiness](check-source-readiness.md), [Drive the workers with a probe](drive-the-workers-with-a-probe.md).

A job is work queued to run on its own. A fetcher is the loop that works one queue. A slot is one place for a running attempt.

## Diagram

```mermaid
flowchart TD
  START(["A fetcher wakes or its poll is due"])
  S1{"Not draining, and a slot free?"}
  S2{"A source ready, not wholly paused?"}
  S3["Promote due jobs, take a batch"]
  S4{"Jobs taken or promoted?"}
  S5["Hold slots, start each attempt"]
  S6{"An older attempt of this job still held?"}
  S7["Abort it as lease lost, track the new attempt"]
  S8{"Leases lost too often?"}
  S9["Run the job by its kind"]
  S10{"The handler returned?"}
  S11[["Turn an error into a job outcome"]]
  S12{"Which outcome?"}
  E1(["E1: continues"])
  E2(["E2: dead"])
  E3(["E3: succeeded"])
  E4(["E4: retry"])
  E5(["E5: failed"])
  E6(["E6: dead"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| S8
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"yes"| E2
  S8 -->|"no"| S9
  S9 --> S10
  S10 -->|"yes"| E3
  S10 -->|"no"| S11
  S11 --> S12
  S12 -->|"retry"| E4
  S12 -->|"failed"| E5
  S12 -->|"dead"| E6
  S12 -->|"lease lost"| E7
  click S11 href "turn-an-error-into-a-job-outcome.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E7 neutral
  class E3 ok
  class S11 link
```

Links in the diagram: [Turn an error into a job outcome](turn-an-error-into-a-job-outcome.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The fetcher drains, no slot is free, no source is ready, a source is paused as a whole, or a take finds nothing. | No HTTP answer. No job starts; the fetcher waits for the next wake or poll. | [queue-fetcher.test.ts](../../packages/core/src/worker/queue-fetcher.test.ts): "a fetcher that began to drain takes nothing again, even for a wake or a promotion"; [worker-framework-step.test.ts](../../packages/testing/test/kernel/worker-framework-step.test.ts): "the job waits and one warning is logged; step 0002 releases it at the next wake"; [queue-pauses-workers.test.ts](../../packages/testing/test/kernel/queue-pauses-workers.test.ts): "the runtime's workers take nothing from a paused queue until it is resumed" |
| E2 | `dead` | The job's leases were lost too often. | No HTTP answer. The handler never runs; history keeps `core.job_lease_lost`, and the job's own receipt stays `accepted`. | [queue-fetcher.test.ts](../../packages/core/src/worker/queue-fetcher.test.ts): "ends the job and never runs its handler"; [worker-end-unit.test.ts](../../packages/testing/test/kernel/worker-end-unit.test.ts): "a command job whose end unit fails again and again stays takeable with its receipt accepted, until a unit ends it dead with the receipt still accepted" |
| E3 | `succeeded` | The handler returns and its unit completes the attempt. | No HTTP answer. The job leaves the queue as completed. | [worker-retries.test.ts](../../packages/testing/test/kernel/worker-retries.test.ts): "an unavailable attempt is rescheduled inside the policy bound, and the next attempt succeeds"; [worker-stop.test.ts](../../packages/testing/test/kernel/worker-stop.test.ts): "a job that settles before the deadline is completed and nothing is abandoned" |
| E4 | `retry` | The handler fails with an error the policy may retry, and attempts remain. | No HTTP answer. The next attempt is scheduled; the error is kept as the public audience sees it. | [worker-retries.test.ts](../../packages/testing/test/kernel/worker-retries.test.ts): "an unavailable attempt is rescheduled inside the policy bound, and the next attempt succeeds" |
| E5 | `failed` | The handler fails with an error that ends the job, and the job has no dead letter target; or the command answers the recorded failure of the job's own receipt, with a target or without. | No HTTP answer. History keeps the error; a command job's accepted receipt fails with it, and a receipt that recorded the failure stays as it is. | [worker-retries.test.ts](../../packages/testing/test/kernel/worker-retries.test.ts): "when the policy has no attempts left the job fails and leaves the queue"; [worker-unknown-run.test.ts](../../packages/testing/test/kernel/worker-unknown-run.test.ts): "a job whose run this build does not know ends failed on its first attempt with core.internal"; [dead-job-failed-receipt.test.ts](../../packages/testing/test/kernel/dead-job-failed-receipt.test.ts): "a dead job whose receipt was stored failed by the old rule with a retryable error: its replay ends it failed with that error at once and runs nothing" |
| E6 | `dead` | The handler fails with an error that ends the job, and the job has a dead letter target. | No HTTP answer. The job keeps its input in the state `dead`; a command job's receipt stays `accepted`. | [tenant-hook-jobs.test.ts](../../packages/testing/test/kernel/tenant-hook-jobs.test.ts): "a hook that keeps failing ends dead and stays listed"; [dead-job-accepted-receipt.test.ts](../../packages/testing/test/kernel/dead-job-accepted-receipt.test.ts): "a command job with a dead letter target whose run fails for good ends dead with its input, its own receipt still accepted" |
| E7 | `continues` | An attempt ends after an abort as lease lost: a take handed this process the job again, or the heartbeat no longer kept the attempt. | No HTTP answer. The aborted attempt completes nothing; after a retake the new attempt is renewed, kept to `expireInSeconds` and counted by the probe. | [worker-retake.test.ts](../../packages/testing/test/kernel/worker-retake.test.ts): "aborts the first attempt as lease-lost when the second begins", "is not idle while the second attempt runs, after the first one ended", "renews the second attempt and takes the job no third time", "enforces expireInSeconds on the second attempt"; [queue-fetcher-retake.test.ts](../../packages/core/src/worker/queue-fetcher-retake.test.ts): "a job taken again while an older attempt runs aborts the older one as lease-lost, and its end leaves the newer entry in the map"; [database-restart.postgres.test.ts](../../packages/testing/test/kernel/database-restart.postgres.test.ts): "an app on PostgreSQL keeps its process through a restart of the server" (the older attempt writes nothing and the job completes once, by the second attempt) |

<!-- src: packages/core/src/worker/queue-fetcher.ts:179-235, packages/core/src/worker/queue-fetcher.ts:208-267, packages/core/src/worker/queue-paused.ts:8-21, packages/testing/test/kernel/queue-pauses-workers.test.ts:48, packages/core/src/worker/settle-exhausted-job.ts:6-19, packages/core/src/worker/settle-job-attempt.ts:64-87, packages/core/src/worker/fail-job-receipt.ts:16-60, packages/core/src/worker/queue-fetcher.ts:150-164, packages/core/src/worker/run-job.ts:68-87, packages/core/src/worker/queue-fetcher.test.ts:130, packages/core/src/worker/queue-fetcher.test.ts:149, packages/testing/test/kernel/worker-retries.test.ts:21, packages/testing/test/kernel/worker-retries.test.ts:87, packages/testing/test/kernel/worker-unknown-run.test.ts:9, packages/core/src/worker/run-action-job.ts:170-176, packages/testing/test/kernel/dead-job-failed-receipt.test.ts:62, packages/testing/test/kernel/tenant-hook-jobs.test.ts:116, packages/testing/test/kernel/worker-stop.test.ts:36, packages/testing/test/kernel/worker-end-unit.test.ts:40, packages/testing/test/kernel/worker-framework-step.test.ts:15, packages/core/src/worker/queue-fetcher.ts:168-171, packages/core/src/worker/queue-fetcher.ts:190-191, packages/testing/test/kernel/worker-retake.test.ts:88, packages/testing/test/kernel/worker-retake.test.ts:99, packages/testing/test/kernel/worker-retake.test.ts:115, packages/testing/test/kernel/worker-retake.test.ts:143, packages/core/src/worker/queue-fetcher-retake.test.ts:18, packages/testing/test/kernel/database-restart.postgres.test.ts:166, packages/testing/test/kernel/dead-job-accepted-receipt.test.ts:33 -->

## Steps

- **S1** A sweep runs while the fetcher is not draining and `slots.free()` is above 0. A full fetcher is woken again when an attempt settles.
- **S2** Each round first reads the pauses of the queue once. A source paused for the whole namespace or deployment is skipped, with no promotion and no take. A pause of one scope leaves the source in the take, which leaves out that scope. Every other source is asked [Check source readiness](check-source-readiness.md); one that is behind is skipped.
- **S3** One unit of the namespace scope promotes up to 100 due `scheduled` jobs, then takes up to the free slots. The take reclaims expired leases and leaves out the lanes of every paused scope, however many.
- **S4** A take that promoted jobs counts as work, so the fetcher takes again. A take that skipped locked lanes is retaken after a short jittered pause, at most 3 times in a row.
- **S5** `workerSlots` holds one slot per taken job and gives it back when the attempt settles. Each attempt gets a lease of 3 heartbeats and an abort signal.
- **S6** The fetcher keeps one entry per job in the map of held attempts, for renewals, `expireInSeconds` and the probe. A take that returns a job whose older attempt this process still holds finds that entry.
- **S7** The older attempt is aborted at once with `core.job_lease_lost`. The new attempt takes the entry. The older attempt runs on until its handler ends, completes nothing, and removes only its own entry.
- **S8** A job marked `leasesExhausted` never runs: `settleExhaustedJob` ends it `dead` with the lost-lease error. Its accepted receipt stays `accepted` until an operator [discards](discard-a-dead-letter.md) the job.
- **S9** `runJob` sends an action job through the invoker, an effect job to its executor, and a deadline job to its settler. Effect and deadline jobs of a held tenant are given back. Any other run ends `internal` and is never retried.
- **S10** A command that succeeds completes its attempt in its own unit. The command of a tenant's job that runs in the backend unit is settled `succeeded` afterwards, in a unit of the job's scope.
- **S11** A failed handler is judged by the error taxonomy. A lost lease or a shutdown abort completes nothing, and the lease or the release leaves the job to another take. A command that answers the recorded failure of the job's own receipt did not run, so the job ends `failed` with that error at once, never retried and never read as a lost lease.
- A renewal that fails is asked again after a pause. The attempt is aborted as lease lost only when the heartbeat answers that the store no longer keeps it.
- **S12** The outcome is completed in one unit of the job's scope. An attempt that fails the job also fails the job's accepted receipt in that unit. An attempt that ends it `dead` leaves the receipt `accepted`: an operator may [replay](replay-a-dead-letter.md) the job, and only a discard fails the receipt.
- A pause stops takes only. A job taken before the pause was read runs to its end, and a paused job keeps its place, its attempt count and its timers. A pause holds one sweep after it is stored; a source with a pause is never at rest, so the next sweep reads the pauses again.
- A pause read that fails fails the sweep: nothing is taken and the error is logged as "a sweep of the queue failed".

<!-- src: packages/core/src/worker/queue-fetcher.ts:179-194, packages/core/src/worker/queue-fetcher.ts:208-267, packages/core/src/worker/queue-paused.ts:8-21, packages/core/src/storage/job-store.ts:86-91, packages/core/src/worker/queue-fetcher.ts:300-309, packages/core/src/worker/create-kernel-queue.ts:115-121, packages/core/src/worker/renew-leases.ts:40-51, packages/core/src/worker/queue-fetcher.ts:116, packages/core/src/worker/job-outcome-of-error.ts:40, packages/core/src/worker/take-batch.ts:14-27, packages/core/src/worker/worker-slots.ts:13-28, packages/core/src/worker/queue-fetcher.ts:150-164, packages/core/src/worker/settle-exhausted-job.ts:6-19, packages/core/src/worker/run-job.ts:68-87, packages/core/src/worker/run-action-job.ts:43-187, packages/core/src/write-path/replay-receipt.ts:41-49, packages/core/src/worker/queue-fetcher.ts:106-124, packages/core/src/worker/settle-job-attempt.ts:64-87, packages/core/src/worker/fail-job-receipt.ts:16-60, packages/core/src/worker/queue-fetcher.ts:168-171, packages/core/src/worker/queue-fetcher.ts:190-191 -->

## Settings and limits

- `work.slots`: runtime option, a count per queue; `'*'` gives each action queue its own count, default `4`, and `0` leaves a queue out.
- The action queues are `commands`, `reactions`, `schedules`, `timers` and `hooks`; a queue an executor names gets slots too.
- At most `100` due jobs are promoted per take; the lease of a take is `30000` ms; at most `3` retakes in a row, after a pause under `25` ms.
- The default heartbeat is `10` seconds; a poll comes about every second, longer after failed sweeps.

<!-- src: packages/core/src/runtime/work-role.ts:5-44, packages/core/src/worker/action-queues.ts:7-13, packages/core/src/worker/take-batch.ts:14-27, packages/core/src/worker/queue-fetcher.ts:23-26, packages/core/src/worker/default-heartbeat-seconds.ts:2, packages/core/src/runtime/background-retry-ms.ts:1-20 -->

## Where to go next

- [Turn an error into a job outcome](turn-an-error-into-a-job-outcome.md): how a failed attempt becomes `retry`, `failed` or `dead`.
- [Check source readiness](check-source-readiness.md): when a namespace may give jobs.
- [Pause a queue](pause-a-queue.md): stores a pause that the fetcher reads.
- [Resume a queue](resume-a-queue.md): removes a pause.
- [Replay a dead letter](replay-a-dead-letter.md): puts a dead job back to work.
- [Discard a dead letter](discard-a-dead-letter.md): removes a dead job and fails its receipt.
- [Run a command](run-a-command.md): the command a job runs.
- [Accept an asynchronous command](accept-an-asynchronous-command.md): how a command job is queued.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
