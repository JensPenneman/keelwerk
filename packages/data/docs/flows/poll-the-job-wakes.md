# Poll the job wakes

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker that listens for job wake-ups on the poll feed gets none: the feed ends at once and the worker's own poll finds the jobs.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:64-67 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Poll the change feed](poll-the-change-feed.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker polls for job wakes"])
  S1["Return an empty iteration"]
  E1(["E1: ended"])
  START --> S1
  S1 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result  | When                            | The caller receives                                     | Proved by                                               |
| --- | ------- | ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------- |
| E1  | `ended` | The first read of the iterator. | The iteration is done at once; no wake is ever yielded. | `packages/data/src/fallbacks/poll-change-feed.ts:65-67` |

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:65-67 -->

## Steps

- **S1** The `jobs` method of the poll feed returns an iterable whose first `next` answers `done`. The comment in the code says the workers' own poll is the net.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:64-67 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:64-67 -->

## Where to go next

- [Poll the change feed](poll-the-change-feed.md): the poll feed's wakes for events.
- [Wake a job reader](wake-a-job-reader.md): the feed that does name queues.
- [Take jobs](take-jobs.md): the worker's own poll.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
