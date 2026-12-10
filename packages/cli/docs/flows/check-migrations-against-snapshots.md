# Check migrations against snapshots

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer replays every committed migration file on a scratch database and compares the result with the committed snapshots.

<!-- src: packages/cli/src/commands/db/check.ts:1-60 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db check"])
  S1["Find the apps with migrations"]
  S2{"Any app ships migrations?"}
  S3["Replay files on PGlite"]
  S4{"Catalogue equals snapshots?"}
  E1(["E1: ok exit 0"])
  E2(["E2: failed exit 1"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3 ok
  class E2 err
```

## Endings

| End | Result   | When                                                                 | The caller receives                                                        | Proved by                                                                                                                                                          |
| --- | -------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`     | No app ships migrations.                                             | Exit 0 and the line "no app ships migrations".                             | none                                                                                                                                                               |
| E2  | `failed` | A track has no snapshot, the replay fails, or the catalogue differs. | Exit 1; one note per difference or failure, each starting with the app id. | none                                                                                                                                                               |
| E3  | `ok`     | Every app matches its snapshots.                                     | Exit 0 and per app the line "<app>: <tracks> match their snapshots".       | [db-commands.test.ts](../../test/db-commands.test.ts): "the first file is written for the module, the manifest starts shipping migrations, and every check passes" |

<!-- src: packages/cli/src/commands/db/check.ts:1-60, packages/cli/src/db/scratch-check.ts:1-87, packages/cli/test/db-commands.test.ts:1-109 -->

## Steps

- **S1** The command finds the workspace root, derives the apps and the migration targets of every app that ships migrations.
- **S2** With none, the line "no app ships migrations" is printed.
- **S3** For each app the files run on an embedded PGlite database, the contract steps included; no container starts. A track without a snapshot is a failure naming `keelwerk db generate`.
- **S4** Tables, columns, indexes, foreign keys, types, nullability, defaults and row-level security policies are compared.

<!-- src: packages/cli/src/commands/db/check.ts:1-60, packages/cli/src/db/scratch-check.ts:1-87 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/db/check.ts:1-60, packages/cli/src/db/scratch-check.ts:1-87 -->

## Where to go next

- [Write the next migration file](write-the-next-migration-file.md): when the files and the definitions differ.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
