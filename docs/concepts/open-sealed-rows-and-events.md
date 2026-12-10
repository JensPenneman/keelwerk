# Open sealed rows and events

<!-- page: template=flow-page/1 head=a1eff492 -->

Every read of stored personal data opens it again: rows, events and stream records each have their own part page.

<!-- src: packages/core/src/encryption/sealing-unit.ts:35-58, packages/core/src/encryption/open-row.ts:13-37, packages/core/src/encryption/open-stored-events.ts:6-14, packages/core/src/encryption/open-stored-records.ts:7-13 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Store and read through the storage contract](store-and-read-through-the-storage-contract.md).

Opening never fails a read. A value that cannot be opened, because its key was destroyed or because it was moved to another row, event or field, reads as absent. A history read shows `{ redacted: true }` in its place.

<!-- src: packages/core/src/encryption/open-row.ts:9-12, packages/core/src/encryption/open-personal-values.ts:53-73, packages/core/src/encryption/open-stream-records.ts:17-21 -->

## Diagram

```mermaid
flowchart TD
  START(["A read returns stored data"])
  S1{"What is read?"}
  S2[["Open a stored row"]]
  S3[["Open stored events"]]
  S4[["Open stored records"]]
  E1(["E1: continues"])
  START --> S1
  S1 -->|"rows"| S2
  S1 -->|"events"| S3
  S1 -->|"stream records"| S4
  S2 --> E1
  S3 --> E1
  S4 --> E1
  click S2 href "open-a-stored-row.md"
  click S3 href "open-stored-events.md"
  click S4 href "open-stored-records.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class S2,S3,S4 link
```

Links in the diagram: [Open a stored row](open-a-stored-row.md), [Open stored events](open-stored-events.md), [Open stored records](open-stored-records.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The part opened what it could. | No answer is sent here; the read goes on with the opened rows, events or records. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "a shredded subject key leaves the member absent from the stream as a reader sees it" |

<!-- src: packages/core/src/encryption/seal-process-event.test.ts:96, packages/core/src/encryption/open-personal-values.ts:53-73 -->

## Steps

- **S1** A unit built by `sealingUnit` carries a sealer under a private key. `openStoredEvents` and `openStoredRecords` find it; a unit without one returns events and records as stored.
- **S2** Rows are opened by the unit's own row store on every `find`.
- **S3** Events open in the mode `read` (an unopened value is absent) or `history` (an unopened value is `{ redacted: true }`).
- **S4** Records open with the members the stream declares personal.

<!-- src: packages/core/src/encryption/sealing-unit.ts:37-57, packages/core/src/encryption/personal-sealer-of.ts:6-9, packages/core/src/encryption/open-stored-events.ts:6-14, packages/core/src/encryption/open-stored-records.ts:7-13 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/sealing-unit.ts:35-58 -->

## Where to go next

- [Open a stored row](open-a-stored-row.md): a row with personal fields.
- [Open stored events](open-stored-events.md): events as readers and history see them.
- [Open stored records](open-stored-records.md): records of a stream.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
