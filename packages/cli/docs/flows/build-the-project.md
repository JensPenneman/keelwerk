# Build the project

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer runs the checks of continuous integration on the local machine, then emits JavaScript; the first failing step stops the build.

<!-- src: packages/cli/src/commands/build/build.ts:1-70, packages/cli/src/commands/build/build-steps.ts:1-31 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs build"])
  S1["Test whether the base is a commit"]
  S2{"Biome ci passes?"}
  S3{"Knip passes?"}
  S4{"Layout pass passes?"}
  S5{"tsc -b passes?"}
  S6{"Vitest passes?"}
  S7{"Generate check passes?"}
  S8{"Db check passes?"}
  S9{"Surface diff passes?"}
  E1(["E1: failed exit 1"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| E1
  S5 -->|"yes"| S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 -->|"no"| E1
  S7 -->|"yes"| S8
  S8 -->|"no"| E1
  S8 -->|"yes"| S9
  S9 -->|"no"| E1
  S9 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result   | When               | The caller receives                                                                  | Proved by                                                                                                                   |
| --- | -------- | ------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| E1  | `failed` | A step fails.      | Exit 1 and the note "build failed at `<step title>`"; the steps after it do not run. | [build.test.ts](../../test/build.test.ts): "stops at the first step that fails and exits 1"                                 |
| E2  | `ok`     | Every step passes. | Exit 0 and the line "build passed; dist holds the emitted JavaScript".               | [build.test.ts](../../test/build.test.ts): "skips the surface diff when the base is not a commit, and --base names another" |

<!-- src: packages/cli/src/commands/build/build.ts:1-70, packages/cli/src/commands/build/build-steps.ts:1-31, packages/cli/src/commands/build/run-build-step.ts:1-19, packages/cli/test/build.test.ts:1-117 -->

## Steps

- **S1** The base is `--base` or `origin/main`. When it is no commit, a note says the surface diff is skipped.
- **S2** Step 1 of the list runs `pnpm exec biome ci .`.
- **S3** Step 2 runs `pnpm exec knip`.
- **S4** Step 3 runs `keelwerk doctor --layout`.
- **S5** Step 4 runs `pnpm exec tsc -b`, which checks and emits `dist`.
- **S6** Step 5 runs `pnpm exec vitest run`.
- **S7** Step 6 runs `keelwerk generate --check`.
- **S8** Step 7 runs `keelwerk db check`.
- **S9** Step 8 runs `keelwerk surface diff --base <base>`, and only when the base is a commit. Each step prints "[i/n] <title>" first.

<!-- src: packages/cli/src/commands/build/build.ts:1-70, packages/cli/src/commands/build/build-steps.ts:1-31, packages/cli/src/commands/build/self-command.ts:1-13 -->

## Settings and limits

- `--base`: flag, a git ref, default `origin/main`; the surface diff runs only when it is a commit.

<!-- src: packages/cli/src/commands/build/build.ts:1-70, packages/cli/src/commands/build/build-steps.ts:1-31, packages/cli/src/commands/build/self-command.ts:1-13 -->

## Where to go next

- [Check the project](check-the-project.md): step 3 is its layout pass.
- [Generate artefacts](generate-artefacts.md): step 6 is its check mode.
- [Check migrations against snapshots](check-migrations-against-snapshots.md): step 7.
- [Compare API surfaces](compare-api-surfaces.md): step 8.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
