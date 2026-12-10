# Find the rows a subject owns

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure, or a check of ownership, walks every row a subject owns, one page at a time, without needing a reference to it.

<!-- src: packages/core/src/subjects/owned-rows.ts:127-137 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Start an erasure](start-an-erasure.md), [Erase a subject](erase-a-subject.md), [Check the owner of a subject](check-the-owner-of-a-subject.md).

A row counts when it belongs to a tenant entity with a data subject and that subject is the given one. A row that holds no personal value is found too. Archived rows are always read.

<!-- src: packages/core/src/subjects/owned-rows.ts:85-96, packages/core/src/subjects/owned-rows.ts:127-137 -->

## Diagram

```mermaid
flowchart TD
  START(["A walk over the rows of a subject"])
  S1["List the entities that can own rows"]
  S2{"Cursor is past the last entity?"}
  S3{"Data subject is a path of references?"}
  S4["Find the parent ids backwards"]
  S5["Read the rows by subject or parent ids"]
  S6{"Page limit is reached?"}
  E1(["E1: nothing to do"])
  E2(["E2: left for next run"])
  E3(["E3: done"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| E2
  S6 -->|"no more rows"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The cursor names an entity after the last one. | No HTTP answer. The function answers no rows and `next` is `null`. | `packages/core/src/subjects/owned-rows.ts:143-146` |
| E2 | `left for next run` | The page holds `limit` rows and more remain. | No HTTP answer. The function answers the rows and a `next` cursor to pass back as `after`. | [erasure-request-pages.test.ts](../../packages/testing/test/kernel/erasure-request-pages.test.ts): "the key of a command whose actor is an owned row on another page, on an earlier page, the reference walk, or the subject itself is destroyed once; a foreign actor keeps its own" |
| E3 | `done` | Every entity is read to its end below the limit. | No HTTP answer. The function answers the rows and `next` is `null`. | `packages/core/src/subjects/owned-rows.ts:195` |

<!-- src: packages/core/src/subjects/owned-rows.ts:143-146, packages/core/src/subjects/owned-rows.ts:183-190, packages/core/src/subjects/owned-rows.ts:195, packages/testing/test/kernel/erasure-request-pages.test.ts:164 -->

## Steps

- **S1** Tenant entities with a data subject are listed, sorted by ref. With a `module`, only its entities. `core.effect` and `core.commandReceipt` never.
- **S2** The walk resumes at the entity of the cursor, or at the next one after it.
- **S3** A data subject `id` or a field is read in one step. A path `a.b.c` follows references.
- **S4** The rows of the last hop whose field is the subject are found first, then the rows of each earlier hop whose reference is among those ids, in chunks of 500. The ids are kept in the cursor, in memory only.
- **S5** Rows are read by `field in values`, where an id or a reference takes the canonical subject and another field takes every spelling. Erased rows are read when `includeErased` is set.
- **S6** The read runs on the kernel's own unit with no authorisation plan; the adapter's scope keeps it inside the tenant. The cursor holds the entity, the parent ids, the chunk and the row cursor.

<!-- src: packages/core/src/subjects/owned-rows.ts:85-96, packages/core/src/subjects/handled-elsewhere.ts:2-5, packages/core/src/subjects/owned-rows.ts:143-147, packages/core/src/subjects/owned-rows.ts:159-163, packages/core/src/subjects/owned-rows.ts:52-83, packages/core/src/subjects/owned-rows.ts:16-21, packages/core/src/subjects/owned-rows.ts:169-182, packages/core/src/subjects/owned-rows.ts:127-137, packages/core/src/subjects/owned-rows.ts:98-107 -->

## Settings and limits

- At most 500 ids are looked up in one chunk.
- `limit`: input of the walk; the most rows one page returns.

<!-- src: packages/core/src/subjects/owned-rows.ts:10, packages/core/src/subjects/owned-rows.ts:117-118 -->

## Where to go next

- [Start an erasure](start-an-erasure.md): the checks of the job, which walk the rows once.
- [Check the owner of a subject](check-the-owner-of-a-subject.md): a walk that reads at most two rows.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
