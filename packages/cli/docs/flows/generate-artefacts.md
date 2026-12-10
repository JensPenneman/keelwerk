# Generate artefacts

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer writes, or with --check compares, the files keelwerk generates from the sources: manifests, API surfaces, apps, transport documents, CLI manifests and first migrations.

<!-- src: packages/cli/src/commands/generate/generate.ts:1-63, packages/cli/src/commands/generate/generate-only.ts:1-20, packages/cli/src/producers/run-producers.ts:1-86 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs generate"])
  S1{"Watch flag absent?"}
  S2{"Every named producer known?"}
  S3["Run the producers"]
  S4{"Any failure or drift?"}
  S5{"Any file written?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: failed exit 1"])
  E4(["E4: ok exit 0"])
  E5(["E5: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| S5
  S4 -->|"yes"| E3
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E5 ok
  class E1,E2,E3 err
```

## Endings

| End | Result        | When                                                                       | The caller receives                                                                       | Proved by                                                                                                                                                                                                                                                                 |
| --- | ------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | `--watch` is given.                                                        | Exit 2 and a message that the watch loop belongs to `keelwerk dev`.                       | none                                                                                                                                                                                                                                                                      |
| E2  | `usage error` | `--only` names a producer that does not exist.                             | Exit 2; the message lists the producers.                                                  | [generate-check.test.ts](../../test/generate-check.test.ts): "an unknown producer is a usage mistake"                                                                                                                                                                     |
| E3  | `failed`      | A producer fails, or `--check` finds a file that differs from its sources. | Exit 1; one note per failure; other files are still written without `--check`.            | [generate-check.test.ts](../../test/generate-check.test.ts): "a project is written once, then passes, and a stale manifest fails naming the move"; [generate-check.test.ts](../../test/generate-check.test.ts): "a deleted generated module file is a drift, not a crash" |
| E4  | `ok`          | No file is written and nothing fails.                                      | Exit 0 and "every artefact is up to date", or "every artefact is current" with `--check`. | [generate-check.test.ts](../../test/generate-check.test.ts): "a project is written once, then passes, and a stale manifest fails naming the move"                                                                                                                         |
| E5  | `ok`          | Files are written and nothing fails.                                       | Exit 0 and one "<path> written" line per file.                                            | [generate-check.test.ts](../../test/generate-check.test.ts): "a project is written once, then passes, and a stale manifest fails naming the move"                                                                                                                         |

<!-- src: packages/cli/src/commands/generate/generate.ts:1-63, packages/cli/src/commands/generate/generate-only.ts:1-20, packages/cli/src/producers/run-producers.ts:1-86, packages/cli/src/producers/run-producers-isolated.ts:1-62, packages/cli/test/generate-check.test.ts:1-173 -->

## Steps

- **S1** The `--watch` flag is declared and always refused; the watch loop is part of the `dev` command.
- **S2** The `--only` flag takes producer names, repeated or comma separated: manifests, surfaces, app, openapi, cli, migrations.
- **S3** The producers run in a child process: manifests first, then surfaces, app, openapi, cli and migrations. Failures are collected, not thrown. With `--check` nothing is written.
- **S4** A failure is a producer error, a drift found by `--check`, or a changed migration track; the last one is a note that names `db generate`.
- **S5** Written files are listed as "<path> written".

<!-- src: packages/cli/src/commands/generate/generate.ts:1-63, packages/cli/src/producers/run-producers.ts:1-86, packages/cli/src/producers/run-producers-isolated.ts:1-62 -->

## Settings and limits

- `--only`: flag, repeatable, producer names; without it every producer runs.
- The producer child process ends after 120000 ms.

<!-- src: packages/cli/src/commands/generate/generate.ts:1-63, packages/cli/src/producers/run-producers.ts:1-86, packages/cli/src/producers/run-producers-isolated.ts:1-62 -->

## Where to go next

- [Write the next migration file](write-the-next-migration-file.md): migrations are written by `db generate`, never here.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
