# Lock sealed rows

<!-- page: template=flow-page/1 head=a1eff492 -->

A locking read on an entity with personal fields rewrites the condition onto tags, locks the rows and returns them opened.

<!-- src: packages/core/src/encryption/sealing-rows.ts:155-170 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

The sealing row store offers `lock` only when the adapter's row store has it.

<!-- src: packages/core/src/encryption/sealing-rows.ts:155-160 -->

## Diagram

```mermaid
flowchart TD
  START(["Rows are locked through the sealing store"])
  S1{"Sort avoids personal fields?"}
  S2[["Plan the encryption of personal data"]]
  S3{"Plan is a scan?"}
  S4["Lock the rows by the rewritten condition"]
  S5["Open the rows, confirm the condition"]
  E1(["E1: core.personal_operator 422"])
  E2(["E2: passed through"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"plan refused"| E2
  S2 -->|"has a plan"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> S5
  S5 --> E4
  click S2 href "plan-the-encryption-of-personal-data.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
  class S2 link
```

Links in the diagram: [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.personal_operator` | A sort key names a personal field. | 422 with an issue on the field: the personal field does not support sort. | `packages/core/src/encryption/check-sortable.ts:9-15` |
| E2 | `passed through` | The plan of the condition is refused. | The error of the plan, unchanged. | `packages/core/src/encryption/sealing-rows.ts:163` |
| E3 | `core.unsupported` | The plan is a prefix scan. | 422: "A prefix scan does not lock rows." | `packages/core/src/encryption/sealing-rows.ts:164-166` |
| E4 | `continues` | The rows are locked and opened. | No answer is sent here; the function answers the locked rows, unsealed and without tags. | `packages/core/src/encryption/sealing-rows.ts:167-168` |

<!-- src: packages/core/src/encryption/check-sortable.ts:6-17, packages/core/src/encryption/sealing-rows.ts:163, packages/core/src/encryption/sealing-rows.ts:164-166, packages/core/src/encryption/sealing-rows.ts:167-168 -->

## Steps

- **S1** `checkSortable` refuses a sort on a personal field, because a sealed value has no order.
- **S2** The condition is rewritten onto the tags of the personal fields.
- **S3** A plan that marks a scan is refused. A plan with truncated tags is locked and confirmed against the unsealed values.
- **S4** The adapter locks with the rewritten condition and the field mask left out when the original is to be re-checked.
- **S5** Rows are opened. When the plan asks, the original condition runs again on the unsealed values, and a lookup that found nothing does the key read of a found row.

<!-- src: packages/core/src/encryption/check-sortable.ts:6-17, packages/core/src/encryption/sealing-rows.ts:163, packages/core/src/encryption/sealing-rows.ts:164-166, packages/core/src/encryption/sealing-rows.ts:61-68, packages/core/src/encryption/sealing-rows.ts:43-58 -->

## Settings and limits

- No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/sealing-rows.ts:155-170 -->

## Where to go next

- [Search sealed rows](search-sealed-rows.md): a text search on the same store.
- [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md): the walk over the condition.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
