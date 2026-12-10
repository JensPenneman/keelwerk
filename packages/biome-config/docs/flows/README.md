# Biome preset flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/biome-config](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Lint a file"]]
  F2[["Check a system reason"]]
  F3[["Check an error code format"]]
  F4[["Check named module types"]]
  F5[["Check pure parts for await"]]
  F6[["Check a file for import effects"]]
  F7[["Check module state"]]
  F8[["Check null in conditions"]]
  F9[["Check type augmentation"]]
  F10[["Check one export per file"]]
  F11[["Check pure parts for platform calls"]]
  F12[["Check assembly files for functions"]]
  F13[["Check restricted imports"]]
  F14[["Check process globals"]]
  F15[["Check the file length"]]
  F1 --> F2
  F1 --> F3
  F1 --> F4
  F1 --> F5
  F1 --> F6
  F1 --> F7
  F1 --> F8
  F1 --> F9
  F1 --> F10
  F1 --> F11
  F1 --> F12
  F1 --> F13
  F1 --> F14
  F1 --> F15
  click F1 href "lint-a-file.md"
  click F2 href "check-a-system-reason.md"
  click F3 href "check-an-error-code-format.md"
  click F4 href "check-named-module-types.md"
  click F5 href "check-pure-parts-for-await.md"
  click F6 href "check-a-file-for-import-effects.md"
  click F7 href "check-module-state.md"
  click F8 href "check-null-in-conditions.md"
  click F9 href "check-type-augmentation.md"
  click F10 href "check-one-export-per-file.md"
  click F11 href "check-pure-parts-for-platform-calls.md"
  click F12 href "check-assembly-files-for-functions.md"
  click F13 href "check-restricted-imports.md"
  click F14 href "check-process-globals.md"
  click F15 href "check-the-file-length.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15 link
```

Links in the map: [Lint a file](lint-a-file.md), [Check a system reason](check-a-system-reason.md), [Check an error code format](check-an-error-code-format.md), [Check named module types](check-named-module-types.md), [Check pure parts for await](check-pure-parts-for-await.md), [Check a file for import effects](check-a-file-for-import-effects.md), [Check module state](check-module-state.md), [Check null in conditions](check-null-in-conditions.md), [Check type augmentation](check-type-augmentation.md), [Check one export per file](check-one-export-per-file.md), [Check pure parts for platform calls](check-pure-parts-for-platform-calls.md), [Check assembly files for functions](check-assembly-files-for-functions.md), [Check restricted imports](check-restricted-imports.md), [Check process globals](check-process-globals.md), [Check the file length](check-the-file-length.md).

<!-- src: packages/biome-config/package.json:12-14, packages/biome-config/preset.jsonc:17-325, packages/biome-config/plugins/as-system-reason.grit:3-15, packages/biome-config/test/plugins.test.ts:137-141 -->

## Flows

<!-- table:flows package=biome-config (written by pnpm docs:tables) -->

| Flow                                                                          | Starts when                                         | Endings    |
| ----------------------------------------------------------------------------- | --------------------------------------------------- | ---------- |
| [Lint a file](lint-a-file.md)                                                 | Biome lints a file                                  | 1: 1 other |
| [Check a system reason](check-a-system-reason.md)                             | Biome lints a file that calls system()              | 2: 2 other |
| [Check an error code format](check-an-error-code-format.md)                   | Biome lints a file that calls defineError           | 3: 3 other |
| [Check named module types](check-named-module-types.md)                       | Biome lints an assembly file or a test              | 2: 2 other |
| [Check pure parts for await](check-pure-parts-for-await.md)                   | Biome lints a module source file                    | 2: 2 other |
| [Check a file for import effects](check-a-file-for-import-effects.md)         | Biome lints a source file                           | 2: 2 other |
| [Check module state](check-module-state.md)                                   | Biome lints a module source file                    | 3: 3 other |
| [Check null in conditions](check-null-in-conditions.md)                       | Biome lints a module source file                    | 2: 2 other |
| [Check type augmentation](check-type-augmentation.md)                         | Biome lints a module source file                    | 2: 2 other |
| [Check one export per file](check-one-export-per-file.md)                     | Biome lints a source file                           | 2: 2 other |
| [Check pure parts for platform calls](check-pure-parts-for-platform-calls.md) | Biome lints a module source file                    | 2: 2 other |
| [Check assembly files for functions](check-assembly-files-for-functions.md)   | Biome lints an assembly file                        | 2: 2 other |
| [Check restricted imports](check-restricted-imports.md)                       | Biome lints a module, transport or core source file | 5: 5 other |
| [Check process globals](check-process-globals.md)                             | Biome lints a source file                           | 4: 4 other |
| [Check the file length](check-the-file-length.md)                             | Biome lints a source or test file                   | 2: 2 other |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

None.

<!-- src: packages/biome-config/package.json:12-19 -->
