# Wake a job reader

<!-- page: template=flow-page/1 head=a1eff492 -->

A reader of the job wake feed gets one wake per namespace, with the queues that became takeable, merged across the pushes since its last read.

<!-- src: packages/data/src/job-wake/job-wake-stream.ts:20-61 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Poll the job wakes](poll-the-job-wakes.md), [Wake from the memory feed](wake-from-the-memory-feed.md).

## Diagram

```mermaid
flowchart TD
  START(["A job reader listens for wakes"])
  S1{"Signal aborted?"}
  S2{"A wake is pending?"}
  S3["Wait for a push or abort"]
  S4["Yield each pending wake"]
  E1(["E1: ended"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| S3
  S2 -->|"yes"| S4
  S3 --> S1
  S4 --> S1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result  | When               | The caller receives                           | Proved by                                                                                              |
| --- | ------- | ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| E1  | `ended` | The signal aborts. | The wake stream finishes; no more wakes come. | `packages/data/src/job-wake/job-wake-stream.ts:41`, `packages/data/src/job-wake/job-wake-stream.ts:50` |

<!-- src: packages/data/src/job-wake/job-wake-stream.ts:41-59 -->

## Steps

- **S1** Each wanted namespace starts with a pending wake that names no queues, because the reader cannot know what committed before it listened.
- **S2** A push of a namespace the reader does not want is ignored.
- **S3** The wait ends on a push or on the abort.
- **S4** Pushes before a read merge: the union of their queues. A wake that names no queue absorbs the rest, so the reader sees `{ namespace }` alone.

<!-- src: packages/data/src/job-wake/job-wake-stream.ts:20-59 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/job-wake/job-wake-stream.ts:20-59 -->

## Where to go next

- [Wake from the memory feed](wake-from-the-memory-feed.md): the in-memory adapter feeds this stream.
- [Take jobs](take-jobs.md): a woken worker takes the jobs.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
