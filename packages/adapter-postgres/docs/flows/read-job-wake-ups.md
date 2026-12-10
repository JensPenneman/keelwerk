# Read job wake-ups

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker asks for job wake-ups and receives the namespaces, and the queues when they are known, in which jobs became takeable.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:236-255, packages/data/src/job-wake/job-wake-stream.ts:20-62 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Send a wake-up after commit](send-a-wake-up-after-commit.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker asks for job wake-ups"])
  S1{"Aborted, closed or notify off?"}
  S2["Register the reader for its namespaces"]
  S3[["Keep a listen connection"]]
  S4["Merge the queues of each payload"]
  S5["Yield the pending wake-ups"]
  E1(["E1: ended"])
  E2(["E2: ended"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> E2
  click S3 href "keep-a-listen-connection.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 neutral
  class S3 link
```

Links in the diagram: [Keep a listen connection](keep-a-listen-connection.md).

## Endings

| End | Result  | When                                                                                         | The caller receives                                                 | Proved by                                                                                                                         |
| --- | ------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended` | The caller's signal is aborted, the adapter is closed, or `accelerations.notify` is `false`. | No HTTP answer; a stream that ends at once and opens no connection. | [postgres-change-feed.test.ts](../../src/postgres-change-feed.test.ts): "a wake after close ends at once and opens no connection" |
| E2  | `ended` | The caller's signal aborts, or the adapter closes, while the stream runs.                    | No HTTP answer; the stream ends and the reader is removed.          | `packages/adapter-postgres/src/postgres-change-feed.ts:251-254`                                                                   |

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:237-238, packages/adapter-postgres/src/postgres-change-feed.ts:251-254, packages/adapter-postgres/src/postgres-change-feed.test.ts:36 -->

## Steps

- **S1** With `notify` off the stream is empty: the workers poll for jobs themselves.
- **S2** Each namespace of the reader starts with a pending wake-up that names no queue, because the reader cannot know what committed before it listened. A wake-up for another namespace is ignored.
- **S3** The session on `kw_jobs` opens at the first reader and is shared. If it cannot open, a warning is logged and the stream stays open. Each time it listens again, every reader is woken for every queue.
- **S4** A payload is `<namespace>:<queue>,<queue>` with percent-encoded names, or `<namespace>:*`. A payload that cannot be read is dropped; a list that cannot be decoded means every queue. Wake-ups of one namespace merge until the reader takes them: the queues join, and one without queues absorbs the rest.
- **S5** The stream yields a namespace with its queues, or the namespace alone for every queue.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:238, packages/data/src/job-wake/job-wake-stream.ts:20-26, packages/adapter-postgres/src/postgres-change-feed.ts:110-132, packages/adapter-postgres/src/postgres-change-feed.ts:242-250, packages/data/src/job-wake/parse-wake-payload.ts:12-19, packages/adapter-postgres/src/decode-job-queues.ts:5-13, packages/data/src/job-wake/job-wake-stream.ts:27-39, packages/data/src/job-wake/job-wake-stream.ts:40-60 -->

## Settings and limits

- `accelerations.notify`: setting, boolean, default `true`; `false` leaves the workers to their own poll.

<!-- src: packages/adapter-postgres/src/switched-off-accelerations.ts:10, packages/adapter-postgres/src/postgres-change-feed.ts:238 -->

## Where to go next

- [Keep a listen connection](keep-a-listen-connection.md): the session that receives the payloads.
- [Send a wake-up after commit](send-a-wake-up-after-commit.md): the sending side of the channel.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
