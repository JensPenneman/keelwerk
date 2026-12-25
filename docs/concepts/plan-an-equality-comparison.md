# Plan an equality comparison

<!-- page: template=flow-page/1 head=a1eff492 -->

An `eq`, `ne`, `in` or `nin` test on a personal field is rewritten to the same operator on the field's equality tag column.

<!-- src: packages/core/src/encryption/plan-encryption.ts:75-109 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

## Diagram

```mermaid
flowchart TD
  START(["An equality test on a personal field"])
  S1{"Field declares an eq index?"}
  S2{"Tag is truncated in a wrong position?"}
  S3{"Operator is in or nin?"}
  S4{"Operand is a list?"}
  S5{"Operands fit the field kind?"}
  S6["Replace each operand by its tag"]
  E1(["E1: core.personal_operator 422"])
  E2(["E2: core.personal_operator 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> E5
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
| E1 | `core.personal_operator` | The field has no derived index with query `eq`. | 422 with an issue on the field: "it declares no eq". | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "what a field does not declare is core.personal_operator" |
| E2 | `core.personal_operator` | The tag has fewer than 128 bits and the test is `ne`, `nin`, under `not` or inside a quantifier. | 422 with an issue on the field: "a truncated equality tag answers only a positive position of the query". | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a truncated tag answers a positive eq and marks the plan approximate" |
| E3 | `core.validation` | The operator is `in` or `nin` and the operand is not a list. | 422: "in takes a list." or "nin takes a list." | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "an operand of the wrong type is a validation error, never a silent miss" |
| E4 | `core.validation` | An operand cannot be normalised to the field's kind. | 422 with an issue on the field: "Not a <kind>." | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "an operand of the wrong type is a validation error, never a silent miss" |
| E5 | `continues` | Every operand has its tag. | No answer is sent here; the condition names the `__eq` column over the tags, and the plan holds `verify`. | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "eq, ne, in and nin move onto the equality tag of the normalised operand" |

<!-- src: packages/core/src/encryption/plan-encryption.ts:82-85, packages/core/src/encryption/plan-encryption.ts:86-89, packages/core/src/encryption/plan-encryption.ts:103-105, packages/core/src/encryption/plan-encryption.ts:92-100, packages/core/src/encryption/plan-encryption.ts:101-108, packages/core/src/encryption/plan-encryption.test.ts:129, packages/core/src/encryption/plan-encryption.test.ts:194, packages/core/src/encryption/plan-encryption.test.ts:209, packages/core/src/encryption/plan-encryption.test.ts:268 -->

## Steps

- **S1** The entity descriptor must hold a derived index whose `field` is this field and whose `query` is `eq`.
- **S2** A tag is truncated when the field's `params.eq.bits` is below 128. A truncated tag answers a positive `eq` or `in` only, outside a quantifier.
- **S3** `in` and `nin` carry a list of operands; `eq` and `ne` carry one.
- **S4** An `in` or `nin` operand that is not an array is refused before any tag is made.
- **S5** Each operand is normalised by the field's normaliser. A decimal takes the digits of the field's scale first, as a stored value does, so `10` and `10.00` give one tag. An operand that does not fit is an error, never a silent miss.
- **S6** The tag is derived from the field's index key and the normalised text. A truncated tag marks the plan `approximate`: the unsealed value decides afterwards.

<!-- src: packages/core/src/encryption/plan-encryption.ts:82-109, packages/core/src/encryption/plan-encryption.ts:19, packages/core/src/encryption/normalized-text.ts:18-20, packages/core/src/encryption/normalized-text.test.ts:25, packages/testing/test/kernel/decimal-rules.test.ts:5 -->

## Settings and limits

- `params.eq.bits`: declared on each personal field; the width of the equality tag. Below 128 bits the tag is truncated.

<!-- src: packages/core/src/encryption/plan-encryption.ts:19, packages/core/src/encryption/plan-encryption.ts:86 -->

## Where to go next

- [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md): the walk that calls this part.
- [Seal the personal values of a row](seal-the-personal-values-of-a-row.md): where the tags are written.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
