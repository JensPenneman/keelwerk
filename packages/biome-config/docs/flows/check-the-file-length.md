# Check the file length

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags a source or test file over 300 non-blank lines as an error.

<!-- src: packages/biome-config/preset.jsonc:152-155 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a source or test file"])
  S1{"File is an entry, migration or generated file?"}
  S2{"Over 300 non-blank lines?"}
  S3{"File has biome-ignore-all with a reason?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E1
  S3 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 neutral
```

## Endings

| End | Result          | When                                                                            | The caller receives                                            | Proved by                                                                                                                                                            |
| --- | --------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is exempt, has 300 lines or fewer, or has a `biome-ignore-all` reason. | No HTTP answer; Biome reports no diagnostic for this file.     | [plugins.test.ts](../../test/plugins.test.ts): "a source file and a test file over the limit fail as errors; migrations, generated files, entries and a reason pass" |
| E2  | `done`          | A non-exempt file has more than 300 non-blank lines.                            | An error diagnostic from `lint/style/noExcessiveLinesPerFile`. | [plugins.test.ts](../../test/plugins.test.ts): "a source file and a test file over the limit fail as errors; migrations, generated files, entries and a reason pass" |

<!-- src: packages/biome-config/preset.jsonc:152-155, packages/biome-config/preset.jsonc:174-196, packages/biome-config/test/plugins.test.ts:155-203 -->

## Steps

- **S1** `src/index.ts` and `src/*/index.ts` are exempt, as are migration files `<track>/<number>-<name>.ts`, `src/module.generated.ts` and `src/keelwerk.generated.ts`.
- **S2** Blank lines do not count; a file of exactly 300 lines passes.
- **S3** A `biome-ignore-all lint/style/noExcessiveLinesPerFile:` comment with a reason silences the rule for the file.

<!-- src: packages/biome-config/preset.jsonc:176-195, packages/biome-config/preset.jsonc:154, packages/biome-config/test/plugins.test.ts:162-169 -->

## Settings and limits

- At most `300` non-blank lines a file; the rule is an error.

<!-- src: packages/biome-config/preset.jsonc:152-155 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
