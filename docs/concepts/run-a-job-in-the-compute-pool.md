# Run a job in the compute pool

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller sends an Argon2id hash or verify to a worker thread, so the event loop never waits for it.

<!-- src: packages/core/src/compute/create-compute-pool.ts:51-56, packages/core/src/compute/create-compute-pool.ts:123-134, packages/core/src/kernel/compute-pool.ts:1-9 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Answer a compute request](answer-a-compute-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller asks for a hash or verify"])
  S1{"The pool is closed?"}
  S2["Queue the job"]
  S3["Give the job to a free worker"]
  S4{"What does the worker report?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: core.internal 500"])
  E5(["E5: core.internal 500"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"hash written"| E2
  S4 -->|"verdict"| E3
  S4 -->|"job failed"| E4
  S4 -->|"worker lost"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unavailable` | The pool has begun to close. | 503: "the computation pool is closed". | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "closes on stop: running work finishes, new work is refused" |
| E2 | `continues` | A hash job finishes. | No answer is sent here; the caller gets the Argon2id PHC string, `$argon2id$v=19$m=…,t=…,p=…$<salt>$<tag>`. | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "hashes and verifies off the main thread, with the same result as the main thread" |
| E3 | `continues` | A verify job finishes. | No answer is sent here; the caller gets `true`, or `false` for a wrong password or a malformed verifier. | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "hashes and verifies off the main thread, with the same result as the main thread" |
| E4 | `core.internal` | The job throws, such as a salt shorter than 16 bytes. | 500: "the computation failed: <message>". The pool stays usable. | [compute-pool.test.ts](../../packages/core/src/compute/compute-pool.test.ts): "turns a failing computation into an internal error and stays usable" |
| E5 | `core.internal` | The worker errors or exits while it runs the job. | 500: "the computation worker stopped: <reason>". | [compute-pool-worker-loss.test.ts](../../packages/core/src/compute/compute-pool-worker-loss.test.ts): "rejects the running job and still lets close finish" |

<!-- src: packages/core/src/compute/create-compute-pool.ts:124-125, packages/core/src/compute/compute-pool.test.ts:135, packages/core/src/compute/run-argon2id-job.ts:25-34, packages/core/src/compute/argon2id-hash.ts:13-20, packages/core/src/compute/compute-pool.test.ts:60, packages/core/src/compute/argon2id-verify.ts:9-13, packages/core/src/compute/create-compute-pool.ts:84-90, packages/core/src/compute/argon2id-tag.ts:11, packages/core/src/compute/compute-pool.test.ts:69, packages/core/src/compute/create-compute-pool.ts:91-102, packages/core/src/compute/compute-pool-worker-loss.test.ts:20 -->

## Steps

- **S1** A job sent after `close` began is refused at once.
- **S2** The job waits in a queue. Workers start when a job needs one, up to the pool size.
- **S3** The first free worker takes the first queued job; the rest wait. A worker runs one job at a time.
- **S4** A hash uses the default parameters. A verify uses the parameters the verifier carries, checked in constant time. A verifier outside the allowed bounds is `false`. A lost worker leaves the pool and the next job starts a new one; an idle worker that exits is removed without an error.

<!-- src: packages/core/src/compute/create-compute-pool.ts:107-130, packages/core/src/compute/argon2id-hash.ts:13-20, packages/core/src/compute/argon2id-verify.ts:9-13, packages/core/src/compute/parse-argon2id-hash.ts:21-33, packages/core/src/compute/create-compute-pool.ts:91-102 -->

## Settings and limits

- `size`: pool option, workers and also jobs at once, default one less than the cores, at least `1` and at most `4`.
- Hash parameters: `19456` KiB of memory, `2` passes, `1` lane and a tag of `32` bytes; the salt has at least `16` bytes.
- A verifier is read only with memory from `8` times its lanes up to `4194304` KiB, `1` to `64` passes and `1` to `64` lanes.

<!-- src: packages/core/src/compute/create-compute-pool.ts:45-57, packages/core/src/compute/argon2id-params.ts:10-15, packages/core/src/compute/argon2id-tag.ts:11, packages/core/src/compute/parse-argon2id-hash.ts:21-31 -->

## Where to go next

- [Close the compute pool](close-the-compute-pool.md): the end of the pool at stop.
- [Answer a compute request](answer-a-compute-request.md): the interpreter's request that calls the pool.
- [Start and stop the runtime](start-and-stop-the-runtime.md): the runtime that creates the pool.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
