# Erase a stream

<!-- page: template=flow-page/1 head=a1eff492 -->

One stream of an entity row that holds the subject's values gets an `erased` event, and the value keys of a row the subject owns are destroyed.

<!-- src: packages/core/src/subjects/erase-stream.ts:91-103 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

A stream here is the event stream of one entity row. A row is owned when its data subject is the erased subject. The function runs in a writing tenant unit, and the row is locked first: everything that decides what to do is read after the lock, so two workers on one erasure append one event.

<!-- src: packages/core/src/subjects/erase-stream.ts:108-117, packages/core/src/subjects/erase-stream.ts:122-127 -->

## Diagram

```mermaid
flowchart TD
  START(["A stream of the subject is visited"])
  S1{"Entity is a tenant entity kept here?"}
  S2{"Row is found under the lock?"}
  S3{"This erasure answered the row before?"}
  S4{"Row is erased already?"}
  S5{"Row is owned, or holds the subject values?"}
  S6{"Row is owned?"}
  S7["Destroy value keys, purge stream records"]
  S8["Append the erased event, write state"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S8
  S8 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5,E6 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The entity is unknown, is handled elsewhere (`core.effect`, `core.commandReceipt`), or is not a tenant entity. | No answer is sent here; the outcome is `skipped`, with `owned` false. | `packages/core/src/subjects/erase-stream.ts:106-107` |
| E2 | `continues` | The row is gone. | No answer is sent here; the outcome is `skipped`. | [erase-stream.test.ts](../../packages/core/src/subjects/erase-stream.test.ts): "a row that is gone is skipped" |
| E3 | `continues` | An `erased` event of this subject is in the stream, and it says owned, or the visit is not nominated, or the row is not owned. | No answer is sent here; the outcome is `replayed`, with `owned` read from that event. | [erase-stream.test.ts](../../packages/core/src/subjects/erase-stream.test.ts): "locks the row first (erased rows included), then looks for an erased event of this erasure" |
| E4 | `continues` | The row is an erased tombstone with no event of this erasure. | No answer is sent here; the outcome is `skipped`, and `owned` is true when the lock says the row is the subject's. | [erase-stream.test.ts](../../packages/core/src/subjects/erase-stream.test.ts): "an erased tombstone with no erased event of this erasure is not erased again, and no subject owns it" |
| E5 | `continues` | The row is not owned and holds no personal field of the subject. | No answer is sent here; the outcome is `skipped`. | `packages/core/src/subjects/erase-stream.ts:142` |
| E6 | `continues` | The row is owned, or holds a personal value of the subject. | No answer is sent here; the outcome is `erased` with `owned` and the ids of the destroyed value keys. | [erased-event-golden.test.ts](../../packages/core/src/subjects/erased-event-golden.test.ts): "owned: its canonical bytes and its hash are pinned" |

<!-- src: packages/core/src/subjects/erase-stream.ts:105-107, packages/core/src/subjects/handled-elsewhere.ts:2, packages/core/src/subjects/erase-stream.ts:111-117, packages/core/src/subjects/erase-stream.ts:131-133, packages/core/src/subjects/erase-stream.ts:137, packages/core/src/subjects/erase-stream.ts:138-142, packages/core/src/subjects/erase-stream.ts:163-199, packages/core/src/subjects/erase-stream.test.ts:57, packages/core/src/subjects/erase-stream.test.ts:71, packages/core/src/subjects/erase-stream.test.ts:120, packages/core/src/subjects/erased-event-golden.test.ts:129 -->

## Steps

- **S1** An effect is settled by [Erase an effect](erase-an-effect.md), and a receipt by [Erase the principals of a subject](erase-the-principals-of-a-subject.md).
- **S2** The row is read with `forUpdate`, archived and erased rows included.
- **S3** An earlier `erased` event is found by the stream and the subject. A nominated visit decides again when the earlier answer treated the row as a mere holder and the row has become the subject's.
- **S4** An erased tombstone has nothing left to do.
- **S5** The fields counted are the personal fields whose data subject is the subject. A row owned by nobody counts as the subject's only when the erasure found it as the subject's.
- **S6** Ownership is read under the lock: the row's data subject is the subject, or is empty and the visit is nominated.
- **S7** The value keys of the sealed fields are handed to `onValueKeys` first, then destroyed. The stream records keyed by this row are purged.
- **S8** The `erased` event carries `subjectId`, `fields` and `owned`. It is written through the write path, as an event of the entity's module with the core's service principal as actor, so sealed columns, tags and index rows are cleared like in any update.

<!-- src: packages/core/src/subjects/erase-stream.ts:105-107, packages/core/src/subjects/erase-stream.ts:111-117, packages/core/src/subjects/erase-stream.ts:118-133, packages/core/src/subjects/erase-stream.ts:137, packages/core/src/subjects/erase-stream.ts:138-143, packages/core/src/subjects/erase-stream.ts:119-127, packages/core/src/subjects/erase-stream.ts:145-161, packages/core/src/subjects/erase-stream.ts:163-198 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/erase-stream.ts:103-200 -->

## Where to go next

- [Erase an effect](erase-an-effect.md): the same step for an effect.
- [Find the rows a subject owns](find-the-rows-a-subject-owns.md): the walk that names the rows.
- [Erase the principals of a subject](erase-the-principals-of-a-subject.md): the step that follows the streams.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
