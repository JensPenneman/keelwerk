# Erase the principals of a subject

<!-- page: template=flow-page/1 head=a1eff492 -->

The receipts, jobs, tickets, value keys and rate buckets of the principals the subject owns are purged: those of its own id, and those of the ids of its rows whose entity names a principal resolver as its `principal`.

<!-- src: packages/core/src/subjects/erase-principals.ts:108-130 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

A principal is who was calling. `ids` are the subject id and the ids of the rows the subject owns, never the ids of rows that only hold one of its values. The function runs in one writing tenant unit and answers how many rows, jobs and buckets it purged; a second call finds none.

<!-- src: packages/core/src/subjects/erase-principals.ts:108-129 -->

## Diagram

```mermaid
flowchart TD
  START(["The principals of a subject are erased"])
  S1["Purge receipts of the given commands"]
  S2["Destroy the request keys of commands"]
  S3["Purge receipts and tickets by principal"]
  S4["Purge jobs, destroy the keys of purged and kept jobs"]
  S5["Destroy the long-lived keys of the ids"]
  S6["Delete the rate buckets"]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Every purge has run. | No answer is sent here; the function returns the number of rows, jobs and buckets purged. | `packages/core/src/subjects/erase-principals.ts:181` |

<!-- src: packages/core/src/subjects/erase-principals.ts:137-182 -->

## Steps

- **S1** Receipts of `commandIds` are purged when they have no principal or one among `ids`, in pages of 500. A receipt of `core.eraseSubject` is never purged.
- **S2** The keys in `commandRequestKeys` are handed to `onValueKeys` first, then destroyed.
- **S3** Receipts by `principalId` are purged. A kept erasure receipt of an erased requester loses its principal document, remote address and user agent. Rows of `live.streamTicket` are purged when the app has them.
- **S4** Command jobs and timers the principals run as are purged; one that is running is kept. A job another principal runs is kept, and so are reaction and effect jobs. The value keys of the secret members of the purged jobs are destroyed. So are those of the principals' command jobs and timers that stay after the purge: one that runs, or one a commit left there since.
- **S5** The long-lived value key of each id, under which its request records are sealed, is destroyed.
- **S6** The rate buckets named in `rateBuckets` are deleted, so no bucket dates the subject's last request.

<!-- src: packages/core/src/subjects/erase-principals.ts:141-154, packages/core/src/subjects/erase-principals.ts:155, packages/core/src/subjects/erase-principals.ts:23-30, packages/core/src/subjects/erase-principals.ts:156-170, packages/core/src/subjects/erase-principals.ts:171-175, packages/core/src/subjects/erase-principals.ts:176-178, packages/core/src/subjects/erase-principals.ts:180 -->

## Settings and limits

- At most 500 rows, ids or buckets are handled in one page or chunk.
- An id that an operator names for a row of such an entity must be unique among the principals of all tenants of the backend: the backend scope keeps what a principal did there by the id alone.

<!-- src: packages/core/src/subjects/erase-principals.ts:11-20 -->

## Where to go next

- [Erase a stream](erase-a-stream.md): the step before this one.
- [Scrub receipt fingerprints](scrub-receipt-fingerprints.md): the receipts of other principals.
- [Complete an erasure receipt](complete-an-erasure-receipt.md): the last step.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
