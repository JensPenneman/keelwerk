# Check a job key

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks whether a queue holds a live job with a given key in the unit's reach.

<!-- src: packages/data/src/sql/sql-job-store.ts:256, packages/data/src/sql/sql-job-keyed.ts:7-17 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller checks a job key"])
  S1{"A live job holds the key?"}
  E1(["E1: ok 200"])
  E2(["E2: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                  | The caller receives | Proved by                                   |
| --- | ------ | ------------------------------------- | ------------------- | ------------------------------------------- |
| E1  | `ok`   | A live job of the queue has the key.  | `true`.             | `packages/data/src/sql/sql-job-keyed.ts:16` |
| E2  | `ok`   | No live job of the queue has the key. | `false`.            | `packages/data/src/sql/sql-job-keyed.ts:16` |

<!-- src: packages/data/src/sql/sql-job-keyed.ts:12-16 -->

## Steps

- **S1** One statement looks for a job of the queue with the key in the unit's reach; a namespace-scope unit looks across scopes.

<!-- src: packages/data/src/sql/sql-job-keyed.ts:12-16, packages/data/src/sql/job-unit-scope-id.ts:7-9 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-keyed.ts:12-16, packages/data/src/sql/job-unit-scope-id.ts:7-9 -->

## Where to go next

- [Apply the key of a job](apply-the-key-of-a-job.md): an enqueue uses keys to merge or replace jobs.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
