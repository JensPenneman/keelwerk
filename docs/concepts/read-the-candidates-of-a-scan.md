# Read the candidates of a scan

<!-- page: template=flow-page/1 head=a1eff492 -->

A scan reads every row the rest of the condition selects, in id order, then opens them and keeps those the original condition matches.

<!-- src: packages/core/src/encryption/scan-selected.ts:11-29, packages/core/src/encryption/scan-candidates.ts:16-20 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Find rows by a scan](find-rows-by-a-scan.md).

A scan never stops short in silence: more rows than the limit end it with an error. The rest of the condition narrows a scan below the limit.

<!-- src: packages/core/src/encryption/scan-candidates.ts:16-20, packages/core/src/encryption/scan-candidates.ts:50-56 -->

## Diagram

```mermaid
flowchart TD
  START(["A scan reads its candidates"])
  S1["Read a page of rows in id order"]
  S2{"More rows than maxScan?"}
  S3{"Another page follows?"}
  S4[["Open a stored row"]]
  S5{"Query has an original condition?"}
  S6["Keep the rows the unsealed values match"]
  E1(["E1: core.scan_limit 422"])
  E2(["E2: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| S1
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| S6
  S5 -->|"no"| E2
  S6 --> E2
  click S4 href "open-a-stored-row.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
  class S4 link
```

Links in the diagram: [Open a stored row](open-a-stored-row.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.scan_limit` | The rows read exceed `maxScan`. | 422: the scan of the entity "reached its limit of" `maxScan` rows. | [personal-fields.test.ts](../../packages/testing/test/kernel/personal-fields.test.ts): "a scan past the adapter limit fails with core.scan_limit" |
| E2 | `continues` | Every page is read and the rows are opened and filtered. | No answer is sent here; the function answers the rows in id order and the position of the first read. | [personal-fields.test.ts](../../packages/testing/test/kernel/personal-fields.test.ts): "a prefix takes the bounded scan, the original condition decides" |

<!-- src: packages/core/src/encryption/scan-candidates.ts:50-56, packages/core/src/encryption/scan-selected.ts:23-29, packages/testing/test/kernel/personal-fields.test.ts:247, packages/testing/test/kernel/personal-fields.test.ts:115, packages/testing/src/conformance/adapter/encrypted-query-cases.ts:226 -->

## Steps

- **S1** A page asks for `min(500, maxScan + 1 - rows read)` rows, sorted by id, after the end cursor of the page before. Archived and locked reads follow the query.
- **S2** One row more than `maxScan` is read on purpose, so the limit is told from an exact fit.
- **S3** The loop ends when a page has no next page or no end cursor.
- **S4** Each candidate is opened with its own key. A value whose key is destroyed reads as absent.
- **S5** A query with no `where` keeps every opened row.
- **S6** The original condition runs on the unsealed values with each personal field's normaliser, so a tag collision cannot show a wrong row.

<!-- src: packages/core/src/encryption/scan-candidates.ts:34-47, packages/core/src/encryption/scan-candidates.ts:39, packages/core/src/encryption/scan-candidates.ts:57, packages/core/src/encryption/scan-selected.ts:24, packages/core/src/encryption/scan-selected.ts:25-28, packages/core/src/encryption/verify-unsealed.ts:10-36 -->

## Settings and limits

- `maxScan`: option of the sealing layer, set from the adapter's `encryptedQueries.maxScan`; a scan that reads more rows fails with `core.scan_limit`.
- At most 500 rows are read in one page.

<!-- src: packages/core/src/encryption/sealing-options.ts:13-14, packages/core/src/encryption/scan-candidates.ts:50-56, packages/core/src/encryption/scan-candidates.ts:8 -->

## Where to go next

- [Find rows by a scan](find-rows-by-a-scan.md): sort and page the rows this flow returns.
- [Open a stored row](open-a-stored-row.md): how one candidate is opened.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
