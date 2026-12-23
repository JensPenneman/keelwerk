# Read the kept jobs of principals

<!-- page: template=flow-page/1 head=a1eff492 -->

After the purge of an erasure, the same unit reads the action jobs of the given principals in the given queues that are still there, so their secret keys can go.

<!-- src: packages/data/src/sql/sql-job-store.ts:127-128, packages/data/src/sql/sql-job-kept.ts:7-33 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An erasure reads the jobs its purge kept"])
  S1["Read the matching jobs in every state"]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result | When          | The caller receives                                                                                                                    | Proved by                                                                                                                                                                                                                                                                                              |
| --- | ------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`   | The read ran. | Each matching job as its queue and what it runs: after the purge, the ones it kept because they ran and any a commit left there since. | [job-kept-cases.ts](../../../testing/src/conformance/adapter/job-kept-cases.ts): "after the purge the running job of the principal is answered with what it runs, and no job the purge does not reach"; "a job of the principal that settled after the purge read it is answered in its new state too" |

<!-- src: packages/data/src/sql/sql-job-store.ts:127-128, packages/data/src/sql/sql-job-kept.ts:19-32, packages/testing/src/conformance/adapter/job-kept-cases.ts:40, packages/testing/src/conformance/adapter/job-kept-cases.ts:58 -->

## Steps

- **S1** One statement reads the jobs of the unit's scope with kind `action`, a queue in the list and a principal in the list, in every state; the erasure action itself is left out. It runs after the purge's delete, so it sees a job that a take made running while the delete ran. It deletes and locks nothing.

<!-- src: packages/data/src/sql/sql-job-kept.ts:19-26 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/sql-job-kept.ts:19-26 -->

## Where to go next

- [Purge jobs of principals](purge-jobs-of-principals.md): the purge this read follows.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
