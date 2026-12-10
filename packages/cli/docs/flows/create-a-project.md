# Create a project

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer creates a new project in the canonical layout: workspace files, the Biome preset, one app and one module; no file is overwritten.

<!-- src: packages/cli/src/commands/init/init.ts:1-53, packages/cli/src/commands/init/init-names-of.ts:1-40, packages/cli/src/init/plan-init.ts:1-72, packages/cli/src/scaffold/write-scaffold.ts:1-33 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs init"])
  S1{"Scope looks like @name?"}
  S2{"App id is valid?"}
  S3{"Module id is valid?"}
  S4["Plan the files"]
  S5{"Dry run?"}
  S6{"Every target file is new?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: ok exit 0"])
  E5(["E5: usage error exit 2"])
  E6(["E6: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| S6
  S5 -->|"yes"| E4
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E6 ok
  class E1,E2,E3,E5 err
```

## Endings

| End | Result        | When                                                                  | The caller receives                                                          | Proved by                                                                                                                                                                                                                                        |
| --- | ------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error` | `--scope` does not match @ and lower-case letters, digits or hyphens. | Exit 2; nothing is written.                                                  | [init.test.ts](../../test/init.test.ts): "names come from flags, and a bad one is a usage mistake that writes nothing"                                                                                                                           |
| E2  | `usage error` | The app id is not kebab-case, or is `core` or `app`.                  | Exit 2; nothing is written.                                                  | [init.test.ts](../../test/init.test.ts): "names come from flags, and a bad one is a usage mistake that writes nothing"                                                                                                                           |
| E3  | `usage error` | The module id is not kebab-case, or is `core` or `app`.               | Exit 2; nothing is written.                                                  | [init.test.ts](../../test/init.test.ts): "names come from flags, and a bad one is a usage mistake that writes nothing"                                                                                                                           |
| E4  | `ok`          | `--dry-run` is given.                                                 | Exit 0 and one "would create <path>" line per file.                          | [init.test.ts](../../test/init.test.ts): "never overwrites a file and lists a dry run without writing"                                                                                                                                           |
| E5  | `usage error` | A file of the plan already exists.                                    | Exit 2; the message names the file; nothing is written.                      | [init.test.ts](../../test/init.test.ts): "never overwrites a file and lists a dry run without writing"                                                                                                                                           |
| E6  | `ok`          | Every file is new.                                                    | Exit 0, one "create <path>" line per file and a line with the next commands. | [init.test.ts](../../test/init.test.ts): "the deployment file is the only default export and the compose file runs start with it"; [init.test.ts](../../test/init.test.ts): "type-checks with tsc -b and passes generate --check once generated" |

<!-- src: packages/cli/src/commands/init/init.ts:1-53, packages/cli/src/commands/init/init-names-of.ts:1-40, packages/cli/src/init/plan-init.ts:1-72, packages/cli/src/scaffold/write-scaffold.ts:1-33, packages/cli/test/init.test.ts:1-205 -->

## Steps

- **S1** The scope is `--scope`, or `@` and the folder name in kebab-case.
- **S2** The app id is `--app`, or the folder name; it must be a kebab-case id other than `core` and `app`.
- **S3** The module id is `--module`, or `starter`; the same rule applies.
- **S4** The plan holds the workspace files, tsconfig, Biome, knip, `.launchway/`, one module and one app. The module and app are the scaffolds of `keelwerk new`.
- **S5** With `--dry-run` every path is printed as "would create <path>" and nothing is written.
- **S6** Every file is checked before the first is written; one that exists stops the command and nothing is written.

<!-- src: packages/cli/src/commands/init/init.ts:1-53, packages/cli/src/commands/init/init-names-of.ts:1-40, packages/cli/src/init/plan-init.ts:1-72, packages/cli/src/scaffold/write-scaffold.ts:1-33 -->

## Settings and limits

- `--scope`: flag, matches `@[a-z0-9-]+`, default `@` and the folder name.
- `--app`: flag, kebab-case, default the folder name; `--module`: flag, kebab-case, default `starter`.
- `--dry-run`: flag, default off.

<!-- src: packages/cli/src/commands/init/init.ts:1-53, packages/cli/src/commands/init/init-names-of.ts:1-40, packages/cli/src/init/plan-init.ts:1-72, packages/cli/src/scaffold/write-scaffold.ts:1-33 -->

## Where to go next

- [Create a part](create-a-part.md): adds a part to the module or app.
- [Run the project in development](run-the-project-in-development.md): the next command after install and generate.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
