# Drive the workers with a probe

<!-- page: template=flow-page/1 head=a1eff492 -->

A test asks the workers' probe for a tick and waits until nothing runs, so the jobs that are due have settled before the test goes on.

<!-- src: packages/testing/src/harness/drain-jobs.ts:5-19, packages/core/src/worker/workers-probe.ts:2-22, packages/core/src/worker/create-kernel-queue.ts:161-232 -->

Reached from: [Take and run a job batch](take-and-run-a-job-batch.md).

The probe is a handle of the kernel queue that a test runtime receives once the workers run. A process with the `serve` role has none.

## Diagram

```mermaid
flowchart TD
  START(["A test calls drainJobs"])
  S1{"The runtime runs workers?"}
  S2[["Check source readiness"]]
  S3["Tick at once: renewals, expiries, polls"]
  S4["Settle the attended runs"]
  S5["Wait one turn of the event loop"]
  S6["Sweep each fetcher not at rest"]
  S7["Wait until the workers are quiet"]
  E1(["E1: core.internal 500"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> E2
  click S2 href "check-source-readiness.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
  class S2 link
```

Links in the diagram: [Check source readiness](check-source-readiness.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The test runtime was started without `workers`, so no probe exists. | 500: "The test runtime runs no workers: start it with `workers`." | none |
| E2 | `continues` | No attended run, renewal, wake, sweep or running job is left. | The number of attempts settled since the last drain: completed, given up, retried or lost. | [create-kernel-queue.test.ts](../../packages/core/src/worker/create-kernel-queue.test.ts): "probe.wake sweeps each fetcher once, after the attended runs"; [due-job-drain.test.ts](../../packages/testing/test/kernel/due-job-drain.test.ts): "takes the job that a promotion makes due in the drain that promotes it" |

<!-- src: packages/testing/src/harness/drain-jobs.ts:5-19, packages/core/src/worker/workers-probe.ts:2-22, packages/core/src/worker/create-kernel-queue.ts:80-86, packages/core/src/worker/create-kernel-queue.test.ts:97, packages/testing/test/kernel/due-job-drain.test.ts:18 -->

## Steps

- **S1** `drainJobs` reads the probe the runtime stored when the workers started. Without it the call fails.
- **S2** `probe.wake()` marks every source that is behind to be checked again at its next sweep.
- **S3** The kernel queue ticks at once: it renews due leases, aborts attempts past `expireInSeconds` and runs the fetchers that have a wake pending.
- **S4** The attended runs, such as a test's own enqueues, settle first, so the sweep that follows finds their jobs.
- **S5** One turn of the event loop delivers the wake-ups that commits already pushed on the in-process feeds.
- **S6** A fetcher is left out only when its last sweep of every namespace came to rest at the clock's reading and every source is one process whose feed notifies. All others sweep once; a queue with a pause is never at rest, so its fetcher always sweeps.
- **S7** `probe.idle()` settles when no attended run, probe sweep or renewal is under way, no fetcher has a wake pending or a sweep running, and no slot runs a job.

<!-- src: packages/testing/src/harness/drain-jobs.ts:5-19, packages/core/src/worker/create-kernel-queue.ts:80-86, packages/core/src/worker/create-kernel-queue.ts:94-134, packages/core/src/worker/create-kernel-queue.ts:154-200, packages/core/src/worker/create-kernel-queue.ts:203-231, packages/core/src/worker/workers-probe.ts:3-18, packages/core/src/worker/queue-fetcher.ts:225-226, packages/core/src/worker/queue-fetcher.ts:262 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/worker/workers-probe.ts:2-22 -->

## Where to go next

- [Check source readiness](check-source-readiness.md): the recheck that a wake asks for.
- [Take and run a job batch](take-and-run-a-job-batch.md): the sweep each fetcher runs.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
