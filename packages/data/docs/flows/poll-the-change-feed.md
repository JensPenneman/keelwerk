# Poll the change feed

<!-- page: template=flow-page/1 head=a1eff492 -->

A reader that waits for changes gets a wake-up for each namespace whose scopes gained events, found by asking the store at an interval.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:15-63 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Poll the job wakes](poll-the-job-wakes.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader waits for change wakes"])
  S1{"Signal aborted?"}
  S2["Ask which scopes moved"]
  S3{"The poll fails?"}
  S4["Report the error"]
  S5{"Any scope moved?"}
  S6["Yield the namespace and scopes"]
  S7["Sleep before the next round"]
  E1(["E1: ended"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 --> S7
  S7 --> S1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result  | When                                                         | The caller receives                           | Proved by                                                                                                  |
| --- | ------- | ------------------------------------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| E1  | `ended` | The signal aborts, before a round or between two namespaces. | The wake stream finishes; no more wakes come. | `packages/data/src/fallbacks/poll-change-feed.ts:49`, `packages/data/src/fallbacks/poll-change-feed.ts:52` |

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:49-62 -->

## Steps

- **S1** The signal is checked before every round and before every namespace.
- **S2** For each namespace the feed asks the adapter for the scopes whose head moved past the marks it holds, page by page. The marks start empty, so the first round names every scope that has events.
- **S3** A poll that throws is caught: the namespace wakes with what it found before the failure, and the round counts as failed.
- **S4** The error goes to `onError` with its namespace. The next round tries again, so a failure costs latency and never an event.
- **S5** The marks are set to the heads that came back.
- **S6** One wake names the namespace and the scope ids that moved.
- **S7** After a good round the pause is `intervalMs`. While rounds fail it is the larger of `intervalMs` and the growing back-off of `backgroundRetryMs`; a good round resets the count.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:19-62 -->

## Settings and limits

- `intervalMs`: option, milliseconds between two polls; `1000` by default.
- `pageSize`: option, scopes asked per query; `1000` by default.
- `random`: option, the jitter of the pause after failed polls; `Math.random` by default.
- `onError`: option, receives the namespace and the error of a failed poll.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:16-18, packages/data/src/fallbacks/poll-change-feed-options.ts:13-20 -->

## Where to go next

- [Poll the job wakes](poll-the-job-wakes.md): the same feed names no queue for jobs.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
