# Create a memory adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A deployment creates the in-memory adapter for a placement; the adapter keeps every row, event and job in the process.

<!-- src: packages/data/src/memory/memory-adapter.ts:22-58 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Run a memory unit](run-a-memory-unit.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment creates a memory adapter"])
  S1{"Placement strategy is shared-tables?"}
  S2["Open the in-memory database"]
  S3["Build the adapter"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result             | When                                           | The caller receives                                                                                                        | Proved by                                                                                                                                                                                                                             |
| --- | ------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unsupported` | The placement strategy is not `shared-tables`. | 422, a `KeelwerkError` of kind `unsupported`: the memory adapter hosts the shared-tables strategy and names the one given. | [memory-adapter.test.ts](../../test/memory-adapter.test.ts): "only shared tables are hosted, the placement id is kept, identity is stable per instance"                                                                               |
| E2  | `ok`               | The strategy is `shared-tables`.               | The adapter with `placementId`, `connect`, `close`, `health`, `unit`, `schema`, `feed` and `identity`.                     | [memory-adapter.test.ts](../../test/memory-adapter.test.ts): "the factory is the adapter `memory` of dialect memory"; [memory-adapter.test.ts](../../test/memory-adapter.test.ts): "a store keeps nothing of one instance in another" |

<!-- src: packages/data/src/memory/memory-adapter.ts:30-57, packages/data/test/memory-adapter.test.ts:7, packages/data/test/memory-adapter.test.ts:34, packages/data/test/memory-adapter.test.ts:55 -->

## Steps

- **S1** The factory has the id `memory` and the dialect `memory`.
- **S2** The clock is the adapter option, else the environment's clock, else the system clock. The cluster identity is `memory-` and a new UUID, with the timeline `1`.
- **S3** `connect` answers the in-memory capabilities with a scan bound of `10000`. `health` answers `{ ok: true }`, or `{ ok: false, detail: 'closed' }` after `close`. `unit` runs a memory unit.

<!-- src: packages/data/src/memory/memory-adapter.ts:10-57 -->

## Settings and limits

- `clock`: option, the time source; the environment's clock, then the system clock, when absent.
- `entities`: option, a lookup of entity descriptors by reference.
- At most `10000` rows are scanned where the store has no index.

<!-- src: packages/data/src/memory/memory-adapter.ts:11, packages/data/src/memory/memory-adapter.ts:36, packages/data/src/memory/memory-adapter.ts:43 -->

## Where to go next

- [Run a memory unit](run-a-memory-unit.md): what the adapter's `unit` does.
- [Wake from the memory feed](wake-from-the-memory-feed.md): the adapter's change feed.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
