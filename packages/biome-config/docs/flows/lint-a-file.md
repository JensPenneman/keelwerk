# Lint a file

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome lints a project file with the preset: it applies the settings, the path overrides and each plugin whose scope holds the file.

<!-- src: packages/biome-config/package.json:12-14, packages/biome-config/preset.jsonc:1-325 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a file"])
  S1["Read the preset"]
  S2["Apply formatter and linter settings"]
  S3["Apply the matching overrides"]
  S4[["Check a system reason"]]
  S5[["Check an error code format"]]
  S6[["Check named module types"]]
  S7[["Check pure parts for await"]]
  S8[["Check a file for import effects"]]
  S9[["Check module state"]]
  S10[["Check null in conditions"]]
  S11[["Check type augmentation"]]
  S12[["Check one export per file"]]
  S13[["Check pure parts for platform calls"]]
  S14[["Check assembly files for functions"]]
  S15[["Check restricted imports"]]
  S16[["Check process globals"]]
  S17[["Check the file length"]]
  E1(["E1: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 --> S11
  S11 --> S12
  S12 --> S13
  S13 --> S14
  S14 --> S15
  S15 --> S16
  S16 --> S17
  S17 --> E1
  click S4 href "check-a-system-reason.md"
  click S5 href "check-an-error-code-format.md"
  click S6 href "check-named-module-types.md"
  click S7 href "check-pure-parts-for-await.md"
  click S8 href "check-a-file-for-import-effects.md"
  click S9 href "check-module-state.md"
  click S10 href "check-null-in-conditions.md"
  click S11 href "check-type-augmentation.md"
  click S12 href "check-one-export-per-file.md"
  click S13 href "check-pure-parts-for-platform-calls.md"
  click S14 href "check-assembly-files-for-functions.md"
  click S15 href "check-restricted-imports.md"
  click S16 href "check-process-globals.md"
  click S17 href "check-the-file-length.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S4,S5,S6,S7,S8,S9,S10,S11,S12,S13,S14,S15,S16,S17 link
```

Links in the diagram: [Check a system reason](check-a-system-reason.md), [Check an error code format](check-an-error-code-format.md), [Check named module types](check-named-module-types.md), [Check pure parts for await](check-pure-parts-for-await.md), [Check a file for import effects](check-a-file-for-import-effects.md), [Check module state](check-module-state.md), [Check null in conditions](check-null-in-conditions.md), [Check type augmentation](check-type-augmentation.md), [Check one export per file](check-one-export-per-file.md), [Check pure parts for platform calls](check-pure-parts-for-platform-calls.md), [Check assembly files for functions](check-assembly-files-for-functions.md), [Check restricted imports](check-restricted-imports.md), [Check process globals](check-process-globals.md), [Check the file length](check-the-file-length.md).

## Endings

| End | Result | When                             | The caller receives                                                                          | Proved by                                                                                         |
| --- | ------ | -------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `done` | Every check has run on the file. | No HTTP answer; Biome reports each diagnostic of the checks, one per flagged place, or none. | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** A project extends `@keelwerk/biome-config/biome`, which resolves to `preset.jsonc`, and adds no plugin path. A plugin listed again in the project's `biome.json` runs twice on a file in both lists.
- **S2** Two spaces, width 100, single quotes, and the recommended rules plus the error rules the preset names.
- **S3** Each override whose `includes` match the path changes rules for that file; they apply in document order.
- **S4** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S5** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S6** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S7** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S8** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S9** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S10** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S11** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S12** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S13** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S14** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S15** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S16** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.
- **S17** Runs on its own scope and reports on its own; a file gets the diagnostics of every check that matches.

<!-- src: packages/biome-config/package.json:12-14, packages/biome-config/preset.jsonc:18-19, packages/biome-config/preset.jsonc:3-12, packages/biome-config/preset.jsonc:121-172, packages/biome-config/preset.jsonc:174-324, packages/biome-config/plugins/fixtures/plugin-redeclare/biome.json:1-9, packages/biome-config/plugins/fixtures/plugin-redeclare/src/main.ts:3, packages/biome-config/plugins/fixtures/plugin-redeclare/scripts/task.ts:3 -->

## Settings and limits

- Indent: `2` spaces; line width `100` columns; quote style single.
- Plugin and rule diagnostics are errors.

<!-- src: packages/biome-config/preset.jsonc:3-12, packages/biome-config/preset.jsonc:121-172 -->

## Where to go next

- [Check a system reason](check-a-system-reason.md): the first check; every check has its own page, linked above.
- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
