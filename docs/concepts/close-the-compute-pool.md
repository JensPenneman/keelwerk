# Close the compute pool

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime closes the pool at stop: running and queued jobs finish, the workers stop, and jobs sent after it are refused.

<!-- src: packages/core/src/compute/create-compute-pool.ts:51-55, packages/core/src/compute/create-compute-pool.ts:135-146, packages/core/src/runtime/stop-phase.ts:87 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Stop the runtime](stop-the-runtime.md), [Run a job in the compute pool](run-a-job-in-the-compute-pool.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime stops the pool"])
  S1{"Close already began?"}
  S2{"Jobs are running or queued?"}
  S3["Wait until the pool is idle"]
  S4["Stop every worker"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> S4
  S4 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | A close began earlier. | No answer is sent; the caller gets the promise of the first close. | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "closes on stop: running work finishes, new work is refused" |
| E2 | `continues` | The pool is idle, or became idle, and every worker is stopped. | No answer is sent; the close promise ends. A pool that never started a worker ends at once. | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "closes an idle pool and a pool that never started"; [compute-pool-worker-loss.test.ts](../../packages/core/src/compute/compute-pool-worker-loss.test.ts): "rejects the running job and still lets close finish" |

<!-- src: packages/core/src/compute/create-compute-pool.ts:136, packages/core/src/compute/compute-pool.test.ts:135, packages/core/src/compute/create-compute-pool.ts:137-145, packages/core/src/compute/compute-pool.test.ts:147, packages/core/src/compute/compute-pool-worker-loss.test.ts:20 -->

## Steps

- **S1** The first call starts the close and every other call returns the same promise. From that call on, new jobs are refused with `core.unavailable`.
- **S2** A running job or a queued job counts as work.
- **S3** The close waits for the running and queued jobs to finish. A job whose worker is lost ends with an error, so it does not block the close.
- **S4** Every worker is terminated and the list of workers is emptied.

<!-- src: packages/core/src/compute/create-compute-pool.ts:68-73, packages/core/src/compute/create-compute-pool.ts:91-98, packages/core/src/compute/create-compute-pool.ts:123-125, packages/core/src/compute/create-compute-pool.ts:136-145 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/compute/create-compute-pool.ts:135-146 -->

## Where to go next

- [Run a job in the compute pool](run-a-job-in-the-compute-pool.md): the jobs that the close waits for.
- [Stop the runtime](stop-the-runtime.md): the order of the stop and its deadline.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
