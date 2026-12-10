# Seal the personal values of a row

<!-- page: template=flow-page/1 head=a1eff492 -->

A row written on a sealing unit has each personal value sealed under the key of its data subject, with an equality tag beside it.

<!-- src: packages/core/src/encryption/seal-row.ts:12-68, packages/core/src/encryption/sealing-rows.ts:141-152 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md).

A data subject is the person a personal value is about. The unit that seals is built by `sealingAdapter`, which wraps every unit of a data adapter. Its row store seals on `insert` and on `update`.

<!-- src: packages/core/src/encryption/sealing-adapter.ts:10-16, packages/core/src/encryption/sealing-unit.ts:35-58 -->

## Diagram

```mermaid
flowchart TD
  START(["A row is inserted or updated"])
  S1{"Entity has personal fields?"}
  S2["Remove the old tag columns"]
  S3{"Value is present?"}
  S4{"Keys are scoped to the subject?"}
  S5{"Data subject is found in the row?"}
  S6{"Subject data key is available?"}
  S7["Seal the value, write its equality tag"]
  S8{"More personal fields?"}
  E1(["E1: continues"])
  E2(["E2: core.not_implemented 501"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| S8
  S3 -->|"yes"| S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"yes"| S3
  S8 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E5 neutral
  class E2 err
  class E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The entity has no personal field. | No answer is sent here; the row goes to the adapter as it is. | none |
| E2 | `core.not_implemented` | A personal field declares `keys` as `subject`. | 501 with code `core.not_implemented`; the write fails. | none |
| E3 | `core.validation` | A present personal value has no data subject in the row. | 422 with an issue on the field: "Needs the data subject" and its path. | none |
| E4 | `core.forbidden` | The subject's data key is gone, because the subject was erased. | 403: "The data subject was erased: personal values cannot be written." | none |
| E5 | `continues` | Every personal value is sealed or absent. | No answer is sent here; the sealed row goes to the adapter. | [sealing-rows-decoy.test.ts](../../packages/core/src/encryption/sealing-rows-decoy.test.ts): "makes the key-store calls of a lookup that finds one row" |

<!-- src: packages/core/src/encryption/seal-row.ts:22-23, packages/core/src/encryption/seal-row.ts:32-36, packages/core/src/encryption/seal-row.ts:37-43, packages/core/src/encryption/create-sealing-context.ts:22-33, packages/core/src/encryption/seal-row.ts:67, packages/core/src/encryption/sealing-rows-decoy.test.ts:95 -->

## Steps

- **S1** `personalFieldsOf` lists the fields whose `personal` is not `false`.
- **S2** Every derived tag column is removed from the copy of the row, so a stale tag never survives.
- **S3** A value that is undefined or null removes its key from the row, so neither its column nor its tag is written for it.
- **S4** A field that declares `keys` as `subject` is refused.
- **S5** The subject comes from the field named by `personal.subject`. A dotted path follows required references to the row that holds it.
- **S6** The data key is looked up once per unit and subject. A lookup that fails is not remembered.
- **S7** The value is sealed as padded JSON under the key, bound to the namespace, entity, row id and field. Each `eq` index of the field gets the tag of the normalised value.

<!-- src: packages/core/src/encryption/personal-fields-of.ts:13-19, packages/core/src/encryption/seal-row.ts:24-31, packages/core/src/encryption/seal-row.ts:32, packages/core/src/encryption/subject-id-of.ts:15-44, packages/core/src/encryption/create-sealing-context.ts:22-39, packages/core/src/encryption/seal-state-column.ts:9-21, packages/core/src/encryption/seal-row.ts:44-65 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/seal-row.ts:17-68 -->

## Where to go next

- [Plan the encryption of personal data](plan-the-encryption-of-personal-data.md): how conditions on the same fields are rewritten.
- [Open a stored row](open-a-stored-row.md): the read side of the same fields.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
