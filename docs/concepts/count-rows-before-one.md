# Count rows before one

<!-- page: template=flow-page/1 head=a1eff492 -->

The position of a row in a query on an entity with personal fields is counted by the adapter with the rewritten condition.

<!-- src: packages/core/src/encryption/sealing-rows.ts:186-196 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Search sealed rows](search-sealed-rows.md).

The sealing row store offers `countBefore` only when the adapter's row store has it.

<!-- src: packages/core/src/encryption/sealing-rows.ts:186-188 -->

## Diagram

```mermaid
flowchart TD
  START(["A position is counted"])
  S1[["Plan the encryption of personal data"]]
  S2{"Plan is a scan or approximate?"}
  S3["Count the rows before the id"]
  E1(["E1: passed through"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"plan refused"| E1
  S1 -->|"has a plan"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> E3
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
| E1 | `passed through` | The plan of the condition is refused. | The error of the plan, unchanged. | `packages/core/src/encryption/sealing-rows.ts:190` |
| E2 | `core.unsupported` | The plan is a prefix scan, or its tags are truncated. | 422: "Positions do not combine with a prefix scan." | `packages/core/src/encryption/sealing-rows.ts:191-193` |
| E3 | `continues` | The adapter counts. | No answer is sent here; the function answers the count of the adapter. | `packages/core/src/encryption/sealing-rows.ts:194` |

<!-- src: packages/core/src/encryption/sealing-rows.ts:190, packages/core/src/encryption/sealing-rows.ts:191-193, packages/core/src/encryption/sealing-rows.ts:194 -->

## Steps

- **S1** The `where` of the query gets a plan.
- **S2** A position does not combine with a scan plan or an approximate plan.
- **S3** The adapter counts with the rewritten condition and the query's other parts, up to the row with the given id.

<!-- src: packages/core/src/encryption/sealing-rows.ts:190, packages/core/src/encryption/sealing-rows.ts:191-193, packages/core/src/encryption/sealing-rows.ts:194 -->

## Settings and limits

- No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/sealing-rows.ts:186-196 -->

## Where to go next

- [Search sealed rows](search-sealed-rows.md): a search on the same store.
- [Lock sealed rows](lock-sealed-rows.md): a locking read on the same store.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
