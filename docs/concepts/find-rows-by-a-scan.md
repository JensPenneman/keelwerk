# Find rows by a scan

<!-- page: template=flow-page/1 head=a1eff492 -->

A find whose condition gets a scan plan returns one page of the rows that the unsealed values select, sorted in memory.

<!-- src: packages/core/src/encryption/scan-find.ts:13-31 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Plan a prefix comparison](plan-a-prefix-comparison.md).

A scan reads every candidate row and decides by the unsealed value, because a sealed value cannot be searched by its start. The cursor of a page is the id of its last row.

<!-- src: packages/core/src/encryption/scan-find.ts:13-17, packages/core/src/encryption/sealing-rows.ts:73 -->

## Diagram

```mermaid
flowchart TD
  START(["A find gets a scan plan"])
  S1{"Page asks first and after only?"}
  S2[["Read the candidates of a scan"]]
  S3["Sort the rows, id last"]
  S4{"Cursor names a row of the scan?"}
  S5["Cut the page, shape the answer"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: passed through 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"read fails"| E2
  S2 -->|"rows read"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  click S2 href "read-the-candidates-of-a-scan.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
  class S2 link
```

Links in the diagram: [Read the candidates of a scan](read-the-candidates-of-a-scan.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unsupported` | The page asks for a position, `before` or `last`. | 422: "A scan pages forward by first and after only." | `packages/core/src/encryption/scan-find.ts:25-30` |
| E2 | `passed through` | The read of the candidates fails, for example with `core.scan_limit`. | The error of the read, unchanged. | `packages/core/src/encryption/scan-find.ts:31` |
| E3 | `core.validation` | `after` is not the id of a row of the sorted scan. | 422: "The cursor does not belong to this scan." | `packages/core/src/encryption/scan-find.ts:46-49` |
| E4 | `continues` | The page is cut. | No answer is sent here; the function answers the rows and `pageInfo`, with `total` when asked and `position` when read. | [personal-fields.test.ts](../../packages/testing/test/kernel/personal-fields.test.ts): "a prefix takes the bounded scan, the original condition decides" |

<!-- src: packages/core/src/encryption/scan-find.ts:25-30, packages/core/src/encryption/scan-find.ts:31, packages/core/src/encryption/scan-find.ts:46-49, packages/core/src/encryption/scan-find.ts:57-67, packages/testing/test/kernel/personal-fields.test.ts:115 -->

## Steps

- **S1** Only `first` and `after` are allowed. A page with a position, `before` or `last` is refused before any row is read.
- **S2** Every row the rest of the condition selects is read, opened and checked against the original condition.
- **S3** Rows are sorted by the query's sort keys. `id` is added last when no key names it, so equal rows keep a fixed order.
- **S4** Without `after` the page starts at the first row. With it, the page starts after the row with that id.
- **S5** The page holds at most `first` rows. `hasNextPage` and `hasPreviousPage` come from the cut. `select` is applied after the cut. `total` is the number of rows selected, when `total` is asked.

<!-- src: packages/core/src/encryption/scan-find.ts:24-31, packages/core/src/encryption/scan-find.ts:31, packages/core/src/encryption/scan-find.ts:32-44, packages/core/src/encryption/scan-find.ts:45-50, packages/core/src/encryption/scan-find.ts:51-67 -->

## Settings and limits

- `maxScan`: option of the sealing layer, set from the adapter's `encryptedQueries.maxScan`; the most rows one scan may read.

<!-- src: packages/core/src/encryption/sealing-options.ts:13-14, packages/core/src/runtime/connect-phase.ts:260 -->

## Where to go next

- [Read the candidates of a scan](read-the-candidates-of-a-scan.md): the rows a scan reads.
- [Plan a prefix comparison](plan-a-prefix-comparison.md): how a prefix becomes a scan.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
