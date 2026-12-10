# Answer with a row

<!-- page: template=flow-page/1 head=a1eff492 -->

A single get, a create, an update, an archive or a restore answers the row with its version as an entity tag.

<!-- src: packages/transport-rest/src/encode-response.ts:84-107, packages/transport-rest/src/encode-response.ts:128-149 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Encode an answer](encode-an-answer.md).

## Diagram

```mermaid
flowchart TD
  START(["A row action succeeded"])
  S1{"Single get returned no row?"}
  S2{"Route has an entity?"}
  S3["Set ETag from the row version"]
  S4{"Single get and If-None-Match matches?"}
  S5["Encode the row"]
  S6{"Route creates a row?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: core.internal 500"])
  E3(["E3: ok 304"])
  E4(["E4: ok 201"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E3,E4,E5 ok
  class E1,E2 err
```

## Endings

| End | Result           | When                                                                        | The caller receives                                                      | Proved by                                                                                                                                          |
| --- | ---------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found` | A single get finds no row for the id.                                       | 404 problem: "The row does not exist."                                   | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a missing row is not_found"                                                      |
| E2  | `core.internal`  | The route has no entity.                                                    | 500 problem: "A row route has no entity."                                | none                                                                                                                                               |
| E3  | `ok`             | A single get carries an `If-None-Match` tag equal to the row's tag, or `*`. | 304 with the `ETag` header and no body.                                  | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a single get answers the row with its ETag, and 304 on a matching If-None-Match" |
| E4  | `ok`             | The action is a create.                                                     | 201 with the row, `ETag`, and `Location` set to the path of the new row. | [requests-commands.test.ts](../../test/requests-commands.test.ts): "create answers 201 with Location and ETag; archive and restore answer the row" |
| E5  | `ok`             | The action is a single get, an update, an archive or a restore.             | 200 with the row and its `ETag`.                                         | [requests-commands.test.ts](../../test/requests-commands.test.ts): "If-Match becomes ifVersion, and a failed precondition is 412"                  |

<!-- src: packages/transport-rest/src/encode-response.ts:128-149, packages/transport-rest/src/encode-response.ts:84-107, packages/transport-rest/src/etag-of.ts:2-4, packages/transport-rest/test/requests-queries.test.ts:121, packages/transport-rest/test/requests-queries.test.ts:97, packages/transport-rest/test/requests-commands.test.ts:63, packages/transport-rest/test/requests-commands.test.ts:17 -->

## Steps

- **S1** A single get reads the first row of the `list` or `items` of its output.
- **S3** The tag is the row's `version` in double quotes, such as `"3"`. A row with no numeric version has no tag.
- **S5** Every member of the row is optional on the wire, and `$masked` is kept, so a row shows which members the caller may not read.

<!-- src: packages/transport-rest/src/encode-response.ts:128-135, packages/transport-rest/src/encode-response.ts:94-98, packages/transport-rest/src/encode-row.ts:21-27 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-rest/src/encode-response.ts:84-107 -->

## Where to go next

- [Encode an answer](encode-an-answer.md): the flow that reaches this page.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
