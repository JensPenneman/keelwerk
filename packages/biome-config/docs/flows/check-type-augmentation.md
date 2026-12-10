# Check type augmentation

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags `declare module` on a `@keelwerk` package and every `declare global`, so types come from declarations and not from augmentation.

<!-- src: packages/biome-config/plugins/no-selection-augmentation.grit:1-12 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module source file"])
  S1{"File in module or app source?"}
  S2{"declare global, or declare module on keelwerk?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 neutral
```

## Endings

| End | Result          | When                                                                     | The caller receives                                                                                                                  | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is out of scope, or its `declare module` names another library. | No HTTP answer; Biome reports no diagnostic for this file.                                                                           | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | The file holds `declare module '@keelwerk/...'` or `declare global`.     | An error diagnostic on the declaration: "no-selection-augmentation: declare module on a @keelwerk package augments framework types." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/no-selection-augmentation.grit:4-12, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on module and app `src/`, except generated files.
- **S2** Each message names what to use instead: the module base for a framework package, `ctx` or the module configuration for a global.

<!-- src: packages/biome-config/preset.jsonc:18-27, packages/biome-config/plugins/no-selection-augmentation.grit:5-11 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/no-selection-augmentation.grit:4-12 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
