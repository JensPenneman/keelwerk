# Count queued jobs

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller counts the queued jobs of a queue in the unit's reach, up to a limit.

<!-- src: packages/data/src/sql/sql-job-store.ts:255, packages/data/src/sql/sql-job-queued.ts:11-22 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller counts queued jobs"])
  S1{"Limit is 0 to 2147483646?"}
  S2["Count the queued jobs"]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result                   | When                                                  | The caller receives                                                                                                | Proved by                                          |
| --- | ------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| E1  | `core.malformed_request` | The limit is not a whole number from 0 to 2147483646. | 400, a `KeelwerkError` of kind `validation`: "the limit of a queued count is a whole number from 0 to 2147483646". | `packages/data/src/sql/check-queued-limit.ts:7-13` |
| E2  | `ok`                     | The count ran.                                        | The number of queued jobs, `scheduled`, `available` or `waiting`; the count stops at `limit + 1`.                  | `packages/data/src/sql/sql-job-queued.ts:17-21`    |

<!-- src: packages/data/src/sql/sql-job-queued.ts:16-21, packages/data/src/sql/check-queued-limit.ts:7-13 -->

## Steps

- **S1** The limit must be an integer from 0 to 2147483646, so that `limit + 1` stays a 32-bit integer.
- **S2** The statement reads at most `limit + 1` rows of the queue in the unit's reach; a namespace-scope unit counts across scopes.

<!-- src: packages/data/src/sql/sql-job-queued.ts:16-21, packages/data/src/sql/check-queued-limit.ts:3-13 -->

## Settings and limits

- `limit`: argument of the call, a whole number from `0` to `2147483646`.

<!-- src: packages/data/src/sql/check-queued-limit.ts:4-8 -->

## Where to go next

- [Enqueue a job](enqueue-a-job.md): a `queuedCap` bounds the queue at the commit.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
