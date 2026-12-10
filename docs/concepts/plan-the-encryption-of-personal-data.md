# Plan the encryption of personal data

<!-- page: template=flow-page/1 head=a1eff492 -->

When a read names a personal field in its condition, the planner rewrites that condition so the stored sealed values are compared by tag, never in the clear.

<!-- src: packages/core/src/encryption/plan-encryption.ts:154-183 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Store and read through the storage contract](store-and-read-through-the-storage-contract.md).

A personal field is a field that holds data about a person. keelwerk stores its value sealed, so a database cannot compare it. The planner (`planEncryption`) turns a comparison into a comparison of equality tags, or into a bounded scan.

<!-- src: packages/core/src/encryption/plan-encryption.ts:40-109, packages/core/src/encryption/plan-encryption.ts:162-183 -->

## Diagram

```mermaid
flowchart TD
  START(["A read names a field in its condition"])
  S1["Walk the condition to its comparisons"]
  S2{"Comparison on a personal field?"}
  S3{"Operator is startsWith, eq, ne, in or nin?"}
  S4{"Operator is startsWith?"}
  S5[["Plan a prefix comparison"]]
  S6[["Plan an equality comparison"]]
  S7{"Part refused the comparison?"}
  S8{"Quantifier with a scan or approximate tag?"}
  E1(["E1: core.personal_operator 422"])
  E2(["E2: passed through"])
  E3(["E3: core.personal_operator 422"])
  E4(["E4: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S8
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 -->|"yes"| E2
  S7 -->|"no"| S8
  S8 -->|"yes"| E3
  S8 -->|"no"| E4
  click S5 href "plan-a-prefix-comparison.md"
  click S6 href "plan-an-equality-comparison.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E4 neutral
  class E1,E3 err
  class S5,S6 link
```

Links in the diagram: [Plan a prefix comparison](plan-a-prefix-comparison.md), [Plan an equality comparison](plan-an-equality-comparison.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.personal_operator` | A personal field is compared with another operator, such as `contains`, `lt` or `gte`. | 422 with an issue on the field whose message is "<op>: <reason>"; the error message reads "<entity>.<field>: the personal field does not support <op> (<reason>)." | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "what a field does not declare is core.personal_operator" |
| E2 | `passed through` | The prefix or equality part refuses the comparison. | The error of the part, unchanged. | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a prefix in an or is still a positive position; under not it is refused" |
| E3 | `core.personal_operator` | A prefix or a truncated tag sits in a condition that holds a relation quantifier. | 422 with an issue on the field `*`: "a prefix or truncated tag cannot be combined with a relation quantifier". | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "a relation quantifier is planned against the related entity and must stay exact" |
| E4 | `continues` | Every comparison gets a plan. | No answer is sent here; the plan (`condition`, `verify`, `scan`, `approximate`) goes on to the row read. | [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "eq, ne, in and nin move onto the equality tag of the normalised operand"; [plan-encryption.test.ts](../../packages/core/src/encryption/plan-encryption.test.ts): "isNull stays on the sealed column and plain fields are untouched" |

<!-- src: packages/core/src/encryption/plan-encryption.ts:75-81, packages/core/src/encryption/personal-operator-error.ts:4-16, packages/core/src/encryption/plan-encryption.ts:169-183, packages/core/src/encryption/plan-encryption.test.ts:129, packages/core/src/encryption/plan-encryption.test.ts:154, packages/core/src/encryption/plan-encryption.test.ts:174, packages/core/src/encryption/plan-encryption.test.ts:194, packages/core/src/encryption/plan-encryption.test.ts:227 -->

## Steps

- **S1** The walk follows `and`, `or` and `not`; `not` flips the position from positive to negative. A relation quantifier (`some`, `none`, `every`, `is`) is walked on the related entity wherever it stands; the comparisons inside it get an exact plan. A quantifier over an unknown relation is returned as it is.
- **S2** A field that is not declared, a field that is not personal and an `isNull` test stay as they are. `isNull` runs on the sealed column.
- **S3** A personal field answers `startsWith`, `eq`, `ne`, `in` and `nin`. Any other operator is refused with the reason of the operator.
- **S4** `startsWith` goes to the prefix part; the four equality operators go to the equality part.
- **S5** The prefix part turns the comparison into a presence test and marks the plan as a scan.
- **S6** The equality part turns the comparison into the same operator on the `__eq` column, over the tag of the normalised operand.
- **S7** A refusal of a part ends the plan; nothing is read from the store.
- **S8** The plan holds `verify` when a personal field was touched and no quantifier is present: the unsealed rows are checked against the original condition afterwards.

<!-- src: packages/core/src/encryption/plan-encryption.ts:111-152, packages/core/src/encryption/plan-encryption.ts:49-52, packages/core/src/encryption/plan-encryption.ts:75-81, packages/core/src/encryption/plan-encryption.ts:169-182 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/plan-encryption.ts:162-183 -->

## Where to go next

- [Plan a prefix comparison](plan-a-prefix-comparison.md): a `startsWith` on a personal field.
- [Plan an equality comparison](plan-an-equality-comparison.md): `eq`, `ne`, `in` or `nin` on a personal field.
- [Seal the personal values of a row](seal-the-personal-values-of-a-row.md): the write side of the same fields.
- [Open a stored row](open-a-stored-row.md): the rows that match are opened after the read.
- [Lock sealed rows](lock-sealed-rows.md): a locking read on the same store.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
