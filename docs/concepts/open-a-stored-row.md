# Open a stored row

<!-- page: template=flow-page/1 head=a1eff492 -->

A stored row comes back with its personal values unsealed and its tag columns removed.

<!-- src: packages/core/src/encryption/open-row.ts:8-37 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Open sealed rows and events](open-sealed-rows-and-events.md).

## Diagram

```mermaid
flowchart TD
  START(["A stored row is read"])
  S1{"Entity has personal fields?"}
  S2["Remove the tag columns"]
  S3{"Stored value is bytes?"}
  S4{"Key found, value fits row and field?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The entity has no personal field. | No answer is sent here; the row is returned as stored. | none |
| E2 | `continues` | A personal field holds something that is not bytes. | No answer is sent here; that field keeps its value as it is. | none |
| E3 | `continues` | The value's key is found and the value belongs to this row and field. | No answer is sent here; the field holds the domain value. | [sealing-rows-decoy.test.ts](../../packages/core/src/encryption/sealing-rows-decoy.test.ts): "makes the key-store calls of a lookup that finds one row" |
| E4 | `continues` | The key is destroyed, or the value was moved to another row or field. | No answer is sent here; the field is absent from the row. | none |

<!-- src: packages/core/src/encryption/open-row.ts:18-19, packages/core/src/encryption/open-row.ts:23-24, packages/core/src/encryption/open-row.ts:25-34, packages/core/src/encryption/open-state-column.ts:9-18, packages/core/src/encryption/sealing-rows-decoy.test.ts:95 -->

## Steps

- **S1** `personalFieldsOf` lists the personal fields of the entity.
- **S2** Every derived tag column is removed, because handlers never see tags.
- **S3** Only a stored `Uint8Array` is opened.
- **S4** The key id is read from the sealed bytes and the key is fetched once per unit. The value opens only with the namespace, entity, row id and field it was sealed for.

<!-- src: packages/core/src/encryption/personal-fields-of.ts:13-19, packages/core/src/encryption/open-row.ts:20-21, packages/core/src/encryption/open-row.ts:22-34 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/open-row.ts:13-37 -->

## Where to go next

- [Seal the personal values of a row](seal-the-personal-values-of-a-row.md): how the value was sealed.
- [Open sealed rows and events](open-sealed-rows-and-events.md): events and records.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
