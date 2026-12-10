# Check named module types

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags an exported `defineModuleBase`, `defineModule` or `defineApp` value that has no named type annotation.

<!-- src: packages/biome-config/plugins/named-module-types.grit:1-9, packages/biome-config/plugins/named-module-types.grit:41 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints an assembly file or a test"])
  S1{"File is base.ts, app.ts or a test?"}
  S2{"Exported value built by a define call?"}
  S3{"Value has a named type?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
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

| End | Result          | When                                                          | The caller receives                                                                                                                            | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | Out of scope, or no exported define call, or a named type.    | No HTTP answer; Biome reports no diagnostic for this file.                                                                                     | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | An exported define value has no annotation, or only `typeof`. | An error diagnostic on the binding: "named-module-types: the exported value of defineModuleBase, defineModule or defineApp has no named type." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/named-module-types.grit:26-41, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on `src/base.ts`, `src/app.ts`, `*.test.ts` and `*.test-d.ts`. A define call in another file, such as `other.ts`, is not checked.
- **S2** A define call counts directly, under `satisfies` or `as`, or through a same-file reference. It is exported by its declaration or by `export { name }`. Bindings in functions or blocks are skipped.
- **S3** An annotation passes unless it is a bare `typeof`. `export const shown: HiddenBase = hidden` passes; `as Demo` and `satisfies Demo` are flagged.

<!-- src: packages/biome-config/preset.jsonc:29-32, packages/biome-config/plugins/named-module-types.grit:10-40 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/named-module-types.grit:26-41 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
