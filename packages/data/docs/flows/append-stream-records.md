# Append stream records

<!-- page: template=flow-page/1 head=a1eff492 -->

A unit appends a batch of records to a stream under a key in the in-memory adapter; each record gets the next sequence number.

<!-- src: packages/data/src/memory/memory-stream-record-store.ts:76-96 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit appends stream records"])
  S1{"Unit is writable?"}
  S2{"Unit has a scope?"}
  S3{"The batch has a record?"}
  S4["Number and store the records"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result                   | When                                     | The caller receives                                                                          | Proved by                                                      |
| --- | ------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| E1  | `core.internal`          | The unit is read-only, or already ended. | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                  | `packages/data/src/memory/memory-unit-context.ts:110-113`      |
| E2  | `core.forbidden`         | The unit has namespace scope.            | 403, a `KeelwerkError` of kind `forbidden`: "a namespace-scope unit reaches no scoped data". | `packages/data/src/memory/memory-unit-context.ts:80-91`        |
| E3  | `core.malformed_request` | The batch is empty.                      | 400, a `KeelwerkError` of kind `validation`: "a batch of records cannot be empty".           | `packages/data/src/memory/memory-stream-record-store.ts:79`    |
| E4  | `ok`                     | The records are stored.                  | The object `{ firstSeq }`, a `bigint`: the sequence number of the first record.              | `packages/data/src/memory/memory-stream-record-store.ts:80-95` |

<!-- src: packages/data/src/memory/memory-stream-record-store.ts:77-95, packages/data/src/memory/memory-unit-context.ts:80-113 -->

## Steps

- **S1** `writable` also refuses a unit whose transaction has ended.
- **S2** The records belong to the unit's scope.
- **S3** An empty batch is refused before anything is written.
- **S4** The counter of the stream and key starts at `1` and rises by the batch size, so numbers are never reused and a rolled-back unit gives them back. Each record keeps the stored form of the SQL table and the adapter clock's instant. The stored bytes are charged to the scope at the commit.

<!-- src: packages/data/src/memory/memory-stream-record-store.ts:76-95 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/memory/memory-stream-record-store.ts:76-95 -->

## Where to go next

- [Run a memory unit](run-a-memory-unit.md): the unit this call runs in.
- [Take the next serial](take-the-next-serial.md): the counters share one table.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
