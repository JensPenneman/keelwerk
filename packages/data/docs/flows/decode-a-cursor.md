# Decode a cursor

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller checks a page cursor (the marker where the next page of rows starts) against its sort and filter, and gets its values and row id.

<!-- src: packages/data/src/sql/decode-cursor.ts:62-97 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Compile a row query](compile-a-row-query.md), [Read a row page](read-a-row-page.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller decodes a page cursor"])
  S1{"Cursor parses as JSON?"}
  S2{"Cursor holds an array of four?"}
  S3{"Names and values are lists of the right count?"}
  S4{"Signature matches the sort and filter?"}
  S5{"Row id is a UUID?"}
  S6{"Every value fits its field type?"}
  S7["Return the values and the row id"]
  E1(["E1: core.cursor_mismatch 422"])
  E2(["E2: core.cursor_mismatch 422"])
  E3(["E3: core.cursor_mismatch 422"])
  E4(["E4: core.cursor_mismatch 422"])
  E5(["E5: core.cursor_mismatch 422"])
  E6(["E6: core.cursor_mismatch 422"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result                 | When                                                                                                   | The caller receives                                                                                                              | Proved by                                                                                                                                                          |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.cursor_mismatch` | The cursor is not base64url-encoded JSON.                                                              | 422, a `KeelwerkError` of kind `validation`: "the cursor is not valid".                                                          | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "not base64url JSON is core.cursor_mismatch"                                                         |
| E2  | `core.cursor_mismatch` | The decoded value is not an array of four members.                                                     | 422 with kind `validation`: "the cursor does not belong to this sort".                                                           | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "not an array is core.cursor_mismatch"; "too few members is core.cursor_mismatch"                    |
| E3  | `core.cursor_mismatch` | The names or the values are not lists, or the number of values differs from the number of sort fields. | 422 with kind `validation`: "the cursor does not belong to this sort".                                                           | none                                                                                                                                                               |
| E4  | `core.cursor_mismatch` | The signature differs from the sort and filter it is checked against.                                  | 422 with kind `validation`: "the cursor was issued for another sort or filter".                                                  | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "another signature is core.cursor_mismatch"                                                          |
| E5  | `core.cursor_mismatch` | The row id is not text in the UUID form.                                                               | 422 with kind `validation`: "the cursor holds no row id".                                                                        | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "an id that is not text is core.cursor_mismatch"; "an id that is not a uuid is core.cursor_mismatch" |
| E6  | `core.cursor_mismatch` | A value does not convert to its field's type.                                                          | 422 with kind `validation`: "the cursor holds a value of the wrong type".                                                        | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "text for a boolean is core.cursor_mismatch"; "a non-uuid ref is core.cursor_mismatch"               |
| E7  | `ok`                   | Every check passes.                                                                                    | The object `{ values, id }`; `values` hold domain values such as `Temporal` instants and `bigint`, a stored `null` stays `null`. | [decode-cursor.test.ts](../../src/sql/decode-cursor.test.ts): "restores the domain values and the id"                                                              |

<!-- src: packages/data/src/sql/decode-cursor.ts:4-6, packages/data/src/sql/decode-cursor.ts:67-72, packages/data/src/sql/decode-cursor.ts:73-79, packages/data/src/sql/decode-cursor.ts:80, packages/data/src/sql/decode-cursor.ts:81-83, packages/data/src/sql/decode-cursor.ts:84-96, packages/data/src/sql/decode-cursor.test.ts:16, packages/data/src/sql/decode-cursor.test.ts:31-36, packages/data/src/sql/decode-cursor.test.ts:40-66, packages/data/src/sql/decode-cursor.test.ts:80-82 -->

## Steps

- **S1** The cursor text is base64url-decoded and parsed as JSON; text that does not parse is refused.
- **S2** The parsed value must be a list of four members: names, raw values, row id and signature.
- **S3** The names and the raw values must be lists, and there must be one raw value for each sort field. The names are not compared with the fields.
- **S4** The signature must equal the one given to `decodeCursor`; `cursorSignature` builds it from the sort and filter, as 8 bytes of a SHA-256 hash in base64url.
- **S5** The row id must be text in the UUID form, in any letter case.
- **S6** Each raw value is converted to the type of its field; a value of the wrong type or shape refuses the cursor, and `null` is accepted.
- **S7** The function returns the converted `values` and the `id`.

<!-- src: packages/data/src/sql/decode-cursor.ts:62-97, packages/data/src/sql/cursor-signature.ts:37-45 -->

## Settings and limits

- The cursor signature is `8` bytes of the SHA-256 hash of the sort and filter.

<!-- src: packages/data/src/sql/cursor-signature.ts:37-45 -->

## Where to go next

- [Compile a row query](compile-a-row-query.md): the flow that calls this one for a paged query.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
