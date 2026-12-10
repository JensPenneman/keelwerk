# Cut an API version

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer adds a dated API version to the ledger of each app, with the changes it adopts.

<!-- src: packages/cli/src/commands/surface/version-new.ts:1-92, packages/cli/src/commands/surface/cut-version.ts:1-22 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs surface version new"])
  S1{"Date is a real date?"}
  S2{"An app is found?"}
  S3{"Ledger and implied head exist?"}
  S4{"Date is after the head?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: usage error exit 2"])
  E5(["E5: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result        | When                                          | The caller receives                                                             | Proved by                                                                                                                                                                                                                                                                                                     |
| --- | ------------- | --------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The date is malformed or does not exist.      | Exit 2.                                                                         | [generate-producers.test.ts](../../test/generate-producers.test.ts): "a date out of order, a malformed date and an unknown app are usage mistakes"                                                                                                                                                            |
| E2  | `usage error` | No app of the workspace matches.              | Exit 2.                                                                         | [generate-producers.test.ts](../../test/generate-producers.test.ts): "a date out of order, a malformed date and an unknown app are usage mistakes"                                                                                                                                                            |
| E3  | `usage error` | The ledger is missing or has no implied head. | Exit 2; the message says to run `keelwerk generate` first.                      | none                                                                                                                                                                                                                                                                                                          |
| E4  | `usage error` | The date is not after the head of the ledger. | Exit 2 and the reason from core.                                                | [generate-producers.test.ts](../../test/generate-producers.test.ts): "a date out of order, a malformed date and an unknown app are usage mistakes"; [generate-producers.test.ts](../../test/generate-producers.test.ts): "the head entry follows the sources one last time, then the new version is appended" |
| E5  | `ok`          | The version is appended.                      | Exit 0, "<path> written" and the line to add to `defineApiVersions` of the app. | [generate-producers.test.ts](../../test/generate-producers.test.ts): "appends the version to the ledger, prints the line for defineApiVersions, and generate --check fails until it is declared"                                                                                                              |

<!-- src: packages/cli/src/commands/surface/version-new.ts:1-92, packages/cli/src/commands/surface/cut-version.ts:1-22, packages/cli/test/generate-producers.test.ts:1-245 -->

## Steps

- **S1** The date has the form `YYYY-MM-DD` and must exist.
- **S2** The apps come from the workspace; `--app` limits them to one.
- **S3** The ledger lives under `generated/api-surface/<app>/ledger.json`; `keelwerk generate` writes it.
- **S4** The head entry is refreshed, then the new entry is appended with its surface hash and the `--change` ids. Earlier apps stay written if an app after them fails.

<!-- src: packages/cli/src/commands/surface/version-new.ts:1-92, packages/cli/src/commands/surface/cut-version.ts:1-22 -->

## Settings and limits

- `--app`: flag, one app; `--change`: flag, repeatable, change ids.

<!-- src: packages/cli/src/commands/surface/version-new.ts:1-92, packages/cli/src/commands/surface/cut-version.ts:1-22 -->

## Where to go next

- [Compare API surfaces](compare-api-surfaces.md): checks the change.
- [Generate artefacts](generate-artefacts.md): fails until the version is declared.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
