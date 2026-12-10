# Wake from the memory feed

<!-- page: template=flow-page/1 head=a1eff492 -->

A reader of the in-memory change feed gets one wake per namespace with the scopes that committed events; a wake names data never.

<!-- src: packages/data/src/memory/memory-change-feed.ts:11-50 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Create a memory adapter](create-a-memory-adapter.md), [Wake a job reader](wake-a-job-reader.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader reads the memory feed"])
  S1["Register the listener"]
  S2{"Signal aborted?"}
  S3{"A wake is pending?"}
  S4["Wait for a commit or abort"]
  S5["Yield the merged wakes"]
  E1(["E1: ended"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 --> S2
  S5 --> S2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result  | When                                                 | The caller receives                                   | Proved by                                                                                                                         |
| --- | ------- | ---------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended` | The signal aborts, before or while the reader waits. | The wake stream finishes and the listener is removed. | [memory-change-feed.test.ts](../../test/memory-change-feed.test.ts): "a signal that is already aborted ends the iterator at once" |

<!-- src: packages/data/src/memory/memory-change-feed.ts:25-49, packages/data/test/memory-change-feed.test.ts:69 -->

## Steps

- **S1** The listener is registered when `wake` is called, so a commit between the call and the first read is not lost. Only the namespaces asked for are kept.
- **S2** An abort stops the listener and ends the loop.
- **S3** The pending map holds one set of scope ids per namespace.
- **S4** A commit or an abort wakes the wait.
- **S5** The wakes of one burst merge into one wake per namespace with its scope ids. The feed reports level `notify`. A rolled-back unit and a read-only unit wake nobody.

<!-- src: packages/data/src/memory/memory-change-feed.ts:12-49 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/memory/memory-change-feed.ts:12-49 -->

## Where to go next

- [Wake a job reader](wake-a-job-reader.md): the same feed's job wakes.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
