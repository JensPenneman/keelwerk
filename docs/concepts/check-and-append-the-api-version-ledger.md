# Check and append the API version ledger

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool checks the ledger, the append-only record of an app's released API versions, against the app, or appends a new entry at its end.

<!-- src: packages/core/src/api-versions/check-ledger.ts:38-132, packages/core/src/api-versions/append-ledger-entry.ts:4-18, packages/core/src/api-versions/api-version-ledger.ts:13-20 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Diff two surfaces for a version change](diff-two-surfaces-for-a-version-change.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool calls the ledger functions"])
  S1{"Appending an entry?"}
  S2{"Entry version after the newest?"}
  S3{"Ledger app equals the app?"}
  S4{"Versions strictly increasing?"}
  S5{"Every recorded change registered?"}
  S6{"Every declared version has an entry?"}
  S7{"Adopted change ids equal?"}
  S8{"Head hash and modules equal?"}
  S9{"No undeclared entry from the oldest on?"}
  S10{"Any problem noted?"}
  E1(["E1: core.api_version_invalid 400"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no, check"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  S3 -->|"yes"| S4
  S3 -->|"no, note it"| S4
  S4 -->|"yes"| S5
  S4 -->|"no, note it"| S5
  S5 -->|"yes"| S6
  S5 -->|"no, note it"| S6
  S6 -->|"yes"| S7
  S6 -->|"no, note it"| S7
  S7 -->|"yes"| S8
  S7 -->|"no, note it"| S8
  S8 -->|"yes"| S9
  S8 -->|"no, note it"| S9
  S9 -->|"yes"| S10
  S9 -->|"no, note it"| S10
  S10 -->|"no"| E3
  S10 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4 ok
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.api_version_invalid` | The entry's version is not after the newest entry's version. | 400: "The ledger of '<app>' ends at '<newest>'; '<version>' cannot be appended." The ledger stays as it is. | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "entries only go on the end: an older or equal date is refused" |
| E2 | `ok` | The ledger is empty, or the entry's version is after the newest. | A new ledger with the entry at the end; the given ledger is not changed. | `packages/core/src/api-versions/append-ledger-entry.ts:10,17` |
| E3 | `ok` | Every check passes. | An empty list of problems. | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "a ledger that agrees with the app has no problem"; [check-ledger.test.ts](../../packages/core/src/api-versions/check-ledger.test.ts): "a ledger that agrees with the app and the registered ids has no problem" |
| E4 | `ok` | At least one check noted a problem. | A list of problems, each with a `code`, a `message` and, for a version, its `version`. | [api-version-ledger.test.ts](../../packages/core/src/api-versions/api-version-ledger.test.ts): "a drifted hash, drifted modules, a missing and an undeclared entry are each named"; [check-ledger.test.ts](../../packages/core/src/api-versions/check-ledger.test.ts): "adopted ids that differ from the ledger are ledgerChangesDrift, released entries included" |

<!-- src: packages/core/src/api-versions/append-ledger-entry.ts:8-18, packages/core/src/api-versions/check-ledger.ts:24-36, packages/core/src/api-versions/check-ledger.ts:131, packages/core/src/api-versions/api-version-ledger.test.ts:45, packages/core/src/api-versions/api-version-ledger.test.ts:61, packages/core/src/api-versions/check-ledger.test.ts:43, packages/core/src/api-versions/api-version-ledger.test.ts:65, packages/core/src/api-versions/check-ledger.test.ts:64 -->

## Steps

- **S1** Appending and checking are two functions: `appendLedgerEntry` takes a ledger and an entry, `checkLedger` takes a ledger, the app id and the entries the app implies.
- **S2** Dates compare as text. An entry is never edited or removed, so a released entry cannot be replaced.
- **S3** A ledger for another app id is the problem `ledgerApp`.
- **S4** An entry whose version does not come after the one before it is the problem `ledgerOrder`.
- **S5** Only when the caller passes the registered change ids: an id no module registers is the problem `ledgerChangeUnknown`.
- **S6** A declared version without an entry is `ledgerEntryMissing`; the checks of the next two steps skip it.
- **S7** A version whose adopted change ids differ from the ledger's, in any order, is `ledgerChangesDrift`; released entries are compared too. Skipped when the app lists no ids.
- **S8** Only the head entry: a differing surface hash is `ledgerHashDrift`, differing module versions `ledgerModulesDrift`. Released entries are never compared.
- **S9** An entry that is not declared and is not older than the oldest declared version is `ledgerEntryUnknown`; older entries are retired versions and stay.
- **S10** All checks run, so the list holds every problem at once, in the order they are found.

<!-- src: packages/core/src/api-versions/append-ledger-entry.ts:4-18, packages/core/src/api-versions/check-ledger.ts:38-132 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/check-ledger.ts:48-132 -->

## Where to go next

- [Diff two surfaces for a version change](diff-two-surfaces-for-a-version-change.md): how a change between two surfaces is classified.
- [Refresh the head entry of the ledger](refresh-the-head-entry-of-the-ledger.md): how the newest entry follows the sources.
- [Read and write the API version ledger file](read-and-write-the-api-version-ledger-file.md): the text of the ledger file.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
