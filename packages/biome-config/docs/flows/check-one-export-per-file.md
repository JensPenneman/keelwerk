# Check one export per file

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags every exported value after the first in a file; types and interfaces are free.

<!-- src: packages/biome-config/plugins/one-export.grit:1-6 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a source file"])
  S1{"File in src and not an exempt file?"}
  S2{"Second exported value in the file?"}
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

| End | Result          | When                                                                     | The caller receives                                                                     | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is exempt, or it exports at most one value.                     | No HTTP answer; Biome reports no diagnostic for this file.                              | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | A second or further exported const, let, function, class or listed name. | An error diagnostic on that export: "one-export: a second exported value in this file." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/one-export.grit:40-47, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on `src/**`, except `base.ts`, `app.ts`, `modules.ts`, `index.ts`, `src/*/index.ts`, migrations, generated files, config files and tests.
- **S2** One exported binding is one unit: `export const a = 1, b = 2` and `export { a, b }` each hold two. The first unit passes; a type-only export is not a unit.

<!-- src: packages/biome-config/preset.jsonc:85-102, packages/biome-config/plugins/one-export.grit:1-6, packages/biome-config/plugins/one-export.grit:12-46 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/one-export.grit:12-32 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
