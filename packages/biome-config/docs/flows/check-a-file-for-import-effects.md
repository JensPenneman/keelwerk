# Check a file for import effects

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags a bare import, a top-level `await` and a top-level expression statement, so that importing a file has no effect.

<!-- src: packages/biome-config/plugins/no-import-effects.grit:1-23 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a source file"])
  S1{"File in src, not a test, bench or config?"}
  S2{"Bare import, top-level await or statement?"}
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

| End | Result          | When                                                                                         | The caller receives                                                                                           | Proved by                                                                                         |
| --- | --------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is outside the scope, or holds only imports, definitions and code inside functions. | No HTTP answer; Biome reports no diagnostic for this file.                                                    | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | The file holds `import 'x'`, a top-level `await`, or a top-level expression statement.       | An error diagnostic: "no-import-effects: a bare import exists only for its effect." or the top-level message. | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/no-import-effects.grit:4-22, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on `src/**`, except `*.config.ts`, `*.bench.ts`, generated files and tests. A script outside `src/`, such as `scripts/seed.ts`, is not checked.
- **S2** An `await` inside a function body, arrow, method or static block passes. A statement `await load();` is reported as an `await`; other statements outside a function body are reported.

<!-- src: packages/biome-config/preset.jsonc:103-114, packages/biome-config/plugins/no-import-effects.grit:5-21 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/no-import-effects.grit:4-22 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
