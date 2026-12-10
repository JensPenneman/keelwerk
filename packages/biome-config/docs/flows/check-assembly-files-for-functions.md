# Check assembly files for functions

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags any function, method, accessor or constructor in `base.ts`, `app.ts` and `modules.ts`.

<!-- src: packages/biome-config/plugins/wiring-only-assembly.grit:1-2 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints an assembly file"])
  S1{"File is base.ts, app.ts or modules.ts?"}
  S2{"Function, method, accessor or constructor?"}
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

| End | Result          | When                                                                      | The caller receives                                                                | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is not an assembly file, or it holds only imports and values.    | No HTTP answer; Biome reports no diagnostic for this file.                         | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | An assembly file holds a function, method, getter, setter or constructor. | An error diagnostic on it: "wiring-only-assembly: a function in an assembly file." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/wiring-only-assembly.grit:3-16, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on `**/src/base.ts`, `**/src/app.ts` and `**/src/modules.ts` only.
- **S2** Function declarations and expressions, arrows, and object or class methods, getters, setters and constructors are flagged. The message asks for a part in a file of its own.

<!-- src: packages/biome-config/preset.jsonc:115-119, packages/biome-config/plugins/wiring-only-assembly.grit:3-15 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/wiring-only-assembly.grit:3-16 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
