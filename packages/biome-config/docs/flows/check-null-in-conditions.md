# Check null in conditions

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags a literal `null` used as a value inside a rule's `where` or `check`, because it never matches.

<!-- src: packages/biome-config/plugins/no-null-in-conditions.grit:1-5, packages/biome-config/plugins/no-null-in-conditions.grit:27 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module source file"])
  S1{"File in module or app source, not a test?"}
  S2{"where or check holds null as a value?"}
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

| End | Result          | When                                                                 | The caller receives                                                                             | Proved by                                                                                         |
| --- | --------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is out of scope, or `where` and `check` hold no null value. | No HTTP answer; Biome reports no diagnostic for this file.                                      | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | `null` is a value in `where` or `check`, as step S2 lists.           | An error diagnostic: "no-null-in-conditions: a literal null in a where or check never matches." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/no-null-in-conditions.grit:15-28, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on module and app `src/`, except generated files and tests.
- **S2** A null counts as a property value, a conditional branch, an array element, or the right side of `??`, `||` or `&&`. `{ isNull: true }` and `x !== null` pass.

<!-- src: packages/biome-config/preset.jsonc:33-44, packages/biome-config/plugins/no-null-in-conditions.grit:6-13, packages/biome-config/plugins/no-null-in-conditions.grit:15-26 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/no-null-in-conditions.grit:15-28 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
