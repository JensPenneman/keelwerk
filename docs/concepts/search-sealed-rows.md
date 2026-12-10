# Search sealed rows

<!-- page: template=flow-page/1 head=a1eff492 -->

A search on an entity with personal fields rewrites the condition onto tags, asks the adapter and returns the rows opened.

<!-- src: packages/core/src/encryption/sealing-rows.ts:171-185 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Lock sealed rows](lock-sealed-rows.md).

The sealing row store offers `search` only when the adapter's row store has it. The search request has no sort of its own, so no sort check runs.

<!-- src: packages/core/src/encryption/sealing-rows.ts:171-173 -->

## Diagram

```mermaid
flowchart TD
  START(["A search runs through the sealing store"])
  S1[["Plan the encryption of personal data"]]
  S2{"Plan is a scan or approximate?"}
  S3["Search with the rewritten condition"]
  S4["Open every row of the page"]
  E1(["E1: passed through"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"plan refused"| E1
  S1 -->|"has a plan"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 --> E3
  click S1 href "plan-the-encryption-of-personal-data.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
  class S1 link
```

Links in the diagram: [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The plan of the condition is refused. | The error of the plan, unchanged. | `packages/core/src/encryption/sealing-rows.ts:175` |
| E2 | `core.unsupported` | The plan is a prefix scan, or its tags are truncated so that rows must be confirmed. | 422: "A search does not combine with a prefix scan." | `packages/core/src/encryption/sealing-rows.ts:176-178` |
| E3 | `continues` | The adapter answers a page. | No answer is sent here; the function answers the page of the adapter with its rows unsealed and without tags. | `packages/core/src/encryption/sealing-rows.ts:179-183` |

<!-- src: packages/core/src/encryption/sealing-rows.ts:175, packages/core/src/encryption/sealing-rows.ts:176-178, packages/core/src/encryption/sealing-rows.ts:179-183 -->

## Steps

- **S1** The `where` of the request gets a plan. A request with no `where` has no plan.
- **S2** A search does not combine with a scan plan or an approximate plan.
- **S3** The request goes on with the rewritten condition and the rest unchanged.
- **S4** Each row is opened. The original condition is not run again.

<!-- src: packages/core/src/encryption/sealing-rows.ts:174-175, packages/core/src/encryption/sealing-rows.ts:176-178, packages/core/src/encryption/sealing-rows.ts:179-182, packages/core/src/encryption/sealing-rows.ts:183 -->

## Settings and limits

- No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/sealing-rows.ts:171-185 -->

## Where to go next

- [Count rows before one](count-rows-before-one.md): the position of a row.
- [Lock sealed rows](lock-sealed-rows.md): a locking read on the same store.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
