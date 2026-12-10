# Show the migration plan

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer lists the migration files and PostgreSQL statements that the definitions call for, per track, and nothing is written.

<!-- src: packages/cli/src/commands/db/plan.ts:1-76 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db plan"])
  S1["Find the workspace and its tracks"]
  S2{"Track named and known?"}
  S3{"Any track differs from its snapshot?"}
  S4["Print the files and statements"]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result        | When                                       | The caller receives                                                      | Proved by                                                                                                                                                          |
| --- | ------------- | ------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error` | A track name is given and no track has it. | Exit 2; the message lists the tracks.                                    | none                                                                                                                                                               |
| E2  | `ok`          | No track differs from its snapshot.        | Exit 0 and the line "the definitions match every snapshot".              | none                                                                                                                                                               |
| E3  | `ok`          | At least one track has files to write.     | Exit 0; per file a line with the track and file id, then its statements. | [db-commands.test.ts](../../test/db-commands.test.ts): "the first file is written for the module, the manifest starts shipping migrations, and every check passes" |

<!-- src: packages/cli/src/commands/db/plan.ts:1-76, packages/cli/src/db/target-of-track.ts:1-13, packages/cli/test/db-commands.test.ts:1-109 -->

## Steps

- **S1** The command finds the workspace root, derives the apps and lists the migration targets of every track.
- **S2** With a track name given, only that track gets a plan; an unknown name is refused and the known tracks are listed.
- **S3** Each track gets a plan against its snapshot under the name next, and no rename is assumed. A track with no change is skipped.
- **S4** Text and table output print each track and file id with its statements; other formats print the files of the plan as data.

<!-- src: packages/cli/src/commands/db/plan.ts:1-76, packages/cli/src/db/render-steps.ts:1-21 -->

## Settings and limits

- `track`: optional argument, a track name such as `library`; without it every track gets a plan.

<!-- src: packages/cli/src/commands/db/plan.ts:1-76, packages/cli/src/db/render-steps.ts:1-21 -->

## Where to go next

- [Write the next migration file](write-the-next-migration-file.md): the plan, written to files.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
