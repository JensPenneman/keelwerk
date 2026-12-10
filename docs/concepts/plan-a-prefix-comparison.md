# Plan a prefix comparison

<!-- page: template=flow-page/1 head=a1eff492 -->

A `startsWith` test on a personal field becomes a presence test plus a bounded scan, because a sealed value cannot be searched by its start.

<!-- src: packages/core/src/encryption/plan-encryption.ts:54-74 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

## Diagram

```mermaid
flowchart TD
  START(["A startsWith on a personal field"])
  S1{"Field declares a prefix query?"}
  S2{"Position is positive, outside a quantifier?"}
  S3{"Operand is text?"}
  S4{"Operand has enough characters?"}
  S5["Replace it by a presence test, mark a scan"]
  E1(["E1: core.personal_operator 422"])
  E2(["E2: core.personal_operator 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.personal_needle_short 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.personal_operator` | The field does not list `prefix` among its queries. | 422 with an issue on the field: "it declares no prefix". | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "what a field does not declare is core.personal_operator" |
| E2 | `core.personal_operator` | The test sits under `not`, or inside a relation quantifier. | 422 with an issue on the field: "a prefix runs only in a positive position of the query". | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a prefix in an or is still a positive position; under not it is refused" |
| E3 | `core.validation` | The operand is not text. | 422: "startsWith takes text." | `packages/core/src/encryption/plan-encryption.ts:58-59` |
| E4 | `core.personal_needle_short` | The normalised operand has fewer code points than `params.prefix.min`. | 422 with an issue on the field: "At least N characters.", with the declared minimum. | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a prefix shorter than the minimum is core.personal_needle_short" |
| E5 | `continues` | Every check passes. | No answer is sent here; the comparison becomes `isNull` with value `false`, and the plan is a scan with `verify`. | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a prefix in an or is still a positive position; under not it is refused" |

<!-- src: packages/core/src/encryption/plan-encryption.ts:55, packages/core/src/encryption/plan-encryption.ts:56, packages/core/src/encryption/plan-encryption.ts:58-60, packages/core/src/encryption/plan-encryption.ts:62-69, packages/core/src/encryption/plan-encryption.ts:70-73, packages/core/src/encryption/plan-encryption.test.ts:168, packages/core/src/encryption/plan-encryption.test.ts:174, packages/core/src/encryption/plan-encryption.test.ts:188, packages/core/src/encryption/plan-encryption.test.ts:194 -->

## Steps

- **S1** The field's `personal.queries` must list `prefix`.
- **S2** A prefix runs in a positive position: under `and`, `or` and at the top, not under `not` and not inside a relation quantifier.
- **S3** The operand must be a string.
- **S4** The operand is normalised by the field's normaliser, and its code points are counted.
- **S5** The scan reads the rows the rest of the condition selects, up to the scan limit, and the unsealed value decides.

<!-- src: packages/core/src/encryption/plan-encryption.ts:55-73, packages/core/src/encryption/scan-candidates.ts:50-56 -->

## Settings and limits

- `params.prefix.min`: declared on each personal field; the fewest code points a prefix needs.
- `maxScan`: option of the sealing layer, set from the adapter's `encryptedQueries.maxScan`; a scan that reads more rows is refused with `core.scan_limit`.

<!-- src: packages/core/src/encryption/plan-encryption.ts:62, packages/core/src/encryption/sealing-options.ts:13-14, packages/core/src/runtime/connect-phase.ts:260, packages/core/src/encryption/scan-candidates.ts:50-56 -->

## Where to go next

- [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md): the walk that calls this part.
- [Find rows by a scan](find-rows-by-a-scan.md): the read that follows the plan.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
