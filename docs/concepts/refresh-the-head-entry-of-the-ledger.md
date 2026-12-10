# Refresh the head entry of the ledger

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool brings the newest ledger entry, the working entry, in line with the surface the sources imply, and leaves every released entry alone.

<!-- src: packages/core/src/api-versions/refresh-head-entry.ts:11-47 -->

Reached from: [Check and append the API version ledger](check-and-append-the-api-version-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool calls refreshHeadEntry"])
  S1{"Newest entry has the implied version?"}
  S2{"Hash, modules and change ids equal?"}
  E1(["E1: core.api_version_invalid 400"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.api_version_invalid` | The ledger has no entries, or its newest entry is of another version than the implied one. | 400: "The ledger of '<app>' has no head entry for '<version>'." The ledger stays as it is. | `packages/core/src/api-versions/refresh-head-entry.ts:24-31` |
| E2 | `ok` | The newest entry already holds the implied surface hash, module versions and change ids. | The given ledger, the same object. | `packages/core/src/api-versions/refresh-head-entry.ts:38` |
| E3 | `ok` | The newest entry differs in its surface hash, its module versions or its change ids. | A copy of the ledger whose newest entry holds the implied hash, modules and change ids; every older entry is unchanged. | `packages/core/src/api-versions/refresh-head-entry.ts:40-46` |

<!-- src: packages/core/src/api-versions/refresh-head-entry.ts:24-31, packages/core/src/api-versions/refresh-head-entry.ts:32-39, packages/core/src/api-versions/refresh-head-entry.ts:40-46, packages/core/src/http/status-of-error.ts:3-7, packages/core/src/http/status-of-error.ts:16 -->

## Steps

- **S1** The newest entry is the working entry. A ledger without entries, or with a newest entry of another version, is refused.
- **S2** Module versions compare as a map. Change ids compare as sets, so the order of `defineApiVersions` never rewrites the ledger. When the implied entry lists no change ids, the entry keeps its own.

<!-- src: packages/core/src/api-versions/refresh-head-entry.ts:7-13, packages/core/src/api-versions/refresh-head-entry.ts:24, packages/core/src/api-versions/refresh-head-entry.ts:32-37, packages/core/src/api-versions/same-change-ids.ts:1-8 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/refresh-head-entry.ts:20-47 -->

## Where to go next

- [Check and append the API version ledger](check-and-append-the-api-version-ledger.md): the checks that compare the ledger with the app.
- [Read and write the API version ledger file](read-and-write-the-api-version-ledger-file.md): the text of the ledger file.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
