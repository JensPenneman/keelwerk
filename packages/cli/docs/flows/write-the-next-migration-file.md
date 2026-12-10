# Write the next migration file

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer writes the next migration file of one track, with its contract file when needed, and updates the snapshot.

<!-- src: packages/cli/src/commands/db/generate.ts:1-93 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db generate"])
  S1{"Name is kebab-case?"}
  S2{"Track known?"}
  S3["Plan the change"]
  S4{"Any change to write?"}
  S5["Write files and snapshot"]
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: ok exit 0"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E4 ok
  class E1,E2 err
```

## Endings

| End | Result        | When                                   | The caller receives                                               | Proved by                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------- | -------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | `--name` is missing or not kebab-case. | Exit 2 and a message naming the form `--name add-isbn`.           | [db-commands.test.ts](../../test/db-commands.test.ts): "the first file is written for the module, the manifest starts shipping migrations, and every check passes"                                                                                                                                                                                   |
| E2  | `usage error` | No track has the given name.           | Exit 2; the message lists the tracks.                             | [db-commands.test.ts](../../test/db-commands.test.ts): "the first file is written for the module, the manifest starts shipping migrations, and every check passes"                                                                                                                                                                                   |
| E3  | `ok`          | The definitions match the snapshot.    | Exit 0 and the line "<track> is up to date; nothing to generate". | none                                                                                                                                                                                                                                                                                                                                                 |
| E4  | `ok`          | The planner returns a plan.            | Exit 0 and one "create <path>" line per file written.             | [db-commands.test.ts](../../test/db-commands.test.ts): "the first file is written for the module, the manifest starts shipping migrations, and every check passes"; [db-commands.test.ts](../../test/db-commands.test.ts): "changed definitions fail generate --check until db generate writes the next file; a rename answered by flag is recorded" |

<!-- src: packages/cli/src/commands/db/generate.ts:1-93, packages/cli/src/db/rename-ask.ts:1-17, packages/cli/src/db/write-track-plan.ts:1-20, packages/cli/test/db-commands.test.ts:1-109 -->

## Steps

- **S1** The `--name` flag is required and must be lower-case words joined by hyphens, such as `add-isbn`.
- **S2** The workspace root, the apps and the migration targets are found; an unknown track is refused and the known tracks are listed.
- **S3** The planner compares the definitions with the snapshot. When a field disappears and another of its kind appears, it asks whether this is a rename; `--rename entity.from=to` answers yes.
- **S4** No change prints "<track> is up to date; nothing to generate" and writes nothing.
- **S5** The files and the snapshot are written, one line "create <path>" per file. A module without a `migrations` directory also gets its manifest updated, with a line that says so.

<!-- src: packages/cli/src/commands/db/generate.ts:1-93, packages/cli/src/db/rename-ask.ts:1-17, packages/cli/src/db/write-track-plan.ts:1-20 -->

## Settings and limits

- `--name`: flag, required, kebab-case, the file is named `NNNN-<name>`.
- `--rename`: flag, repeatable, `entity.from=to`; without a terminal and without the flag a rename question is answered no.

<!-- src: packages/cli/src/commands/db/generate.ts:1-93, packages/cli/src/db/rename-ask.ts:1-17, packages/cli/src/db/write-track-plan.ts:1-20 -->

## Where to go next

- [Show the migration plan](show-the-migration-plan.md): the same plan, written nowhere.
- [Check migrations against snapshots](check-migrations-against-snapshots.md): replay the files on a scratch database.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
