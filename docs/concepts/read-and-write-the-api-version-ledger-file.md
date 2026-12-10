# Read and write the API version ledger file

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool turns the text of `ledger.json` into a ledger, or a ledger into the text of the file. Text without the format header is refused, never guessed.

<!-- src: packages/core/src/api-versions/parse-api-version-ledger.ts:33-48, packages/core/src/api-versions/render-api-version-ledger.ts:1-7 -->

Reached from: [Check and append the API version ledger](check-and-append-the-api-version-ledger.md), [Refresh the head entry of the ledger](refresh-the-head-entry-of-the-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool reads or writes ledger.json"])
  S1{"Read or write?"}
  S2{"Text is valid JSON?"}
  S3{"Format header is keelwerk.ledger/1?"}
  S4{"App and list of versions present?"}
  S5{"Every entry well formed?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.internal 500"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"write"| E6
  S1 -->|"read"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5,E6 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The text is not valid JSON. | 500: "The ledger is not valid JSON." | `packages/core/src/api-versions/parse-api-version-ledger.ts:35-38` |
| E2 | `core.internal` | The text is not an object, or its `format` is not `keelwerk.ledger/1`. | 500: "The ledger does not carry the format 'keelwerk.ledger/1'." | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "rendering and parsing round trip; a file without the header is refused" |
| E3 | `core.internal` | `app` is not a string, or `versions` is not a list. | 500: "The ledger needs an app and a list of versions." | `packages/core/src/api-versions/parse-api-version-ledger.ts:44-46` |
| E4 | `core.internal` | An entry is not an object, lacks a text `version` or `surfaceHash`, holds `modules` that do not map ids to texts, or holds `changes` that are not a list of texts. | 500 with a message that names the fault, and the version when the entry has one. | `packages/core/src/api-versions/parse-api-version-ledger.ts:12-23` |
| E5 | `ok` | The text passes every check. | The ledger: the app, and the entries in file order. | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "rendering and parsing round trip; a file without the header is refused" |
| E6 | `ok` | A ledger is rendered. | The text of the file: keys sorted, two-space indentation, a trailing line feed. | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "golden: the committed form is sorted two-space JSON with the format header" |

<!-- src: packages/core/src/api-versions/parse-api-version-ledger.ts:34-40, packages/core/src/api-versions/parse-api-version-ledger.ts:41-43, packages/core/src/api-versions/parse-api-version-ledger.ts:44-46, packages/core/src/api-versions/parse-api-version-ledger.ts:12-23, packages/core/src/api-versions/parse-api-version-ledger.ts:47, packages/core/src/api-versions/render-api-version-ledger.ts:5-7, packages/core/src/api-versions/api-version-ledger.test.ts:18, packages/core/src/api-versions/api-version-ledger.test.ts:37, packages/core/src/http/status-of-error.ts:36-37 -->

## Steps

- **S1** `parseApiVersionLedger(text)` reads a file; `renderApiVersionLedger(ledger)` writes it. The file lives at `generated/api-surface/<app>/ledger.json`.
- **S2** The text must parse as JSON.
- **S3** The header `format` must be `keelwerk.ledger/1`. A file without it is refused.
- **S4** The file names its app and lists its versions, oldest first.
- **S5** Each entry holds a version, a surface hash, module versions by module id and the ids of its changes.

<!-- src: packages/core/src/api-versions/api-version-ledger.ts:13-20, packages/core/src/api-versions/parse-api-version-ledger.ts:33-47, packages/core/src/api-versions/render-api-version-ledger.ts:5-7, packages/core/src/api-versions/parse-api-version-ledger.ts:11-30 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/parse-api-version-ledger.ts:33-48 -->

## Where to go next

- [Check and append the API version ledger](check-and-append-the-api-version-ledger.md): the checks of a ledger against its app.
- [Refresh the head entry of the ledger](refresh-the-head-entry-of-the-ledger.md): how the newest entry follows the sources.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
