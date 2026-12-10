# Check module state

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags top-level `let` and `var`, and calls or assignments that change a top-level value, because a module keeps no state of its own.

<!-- src: packages/biome-config/plugins/no-module-state.grit:1-8 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module source file"])
  S1{"File in module or app source?"}
  S2{"Top-level let or var?"}
  S3{"Mutation of a top-level name?"}
  S4{"Name declared in the function or built by Temporal?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"yes"| E1
  S4 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 neutral
```

## Endings

| End | Result          | When                                                                       | The caller receives                                                                                                  | Proved by                                                                                         |
| --- | --------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is out of scope, or it has no top-level `let`, `var` or mutation. | No HTTP answer; Biome reports no diagnostic for this file.                                                           | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | A `let` or `var` declaration stands at the top level.                      | An error diagnostic on the declaration: "no-module-state: top-level let or var is state shared between invocations." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E3  | `done`          | A call, assignment, update or delete changes a top-level name.             | An error diagnostic on that code: "no-module-state: this call, assignment or update mutates a top-level binding."    | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/no-module-state.grit:49-94, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on module and app `src/`, except generated files and tests. `src/executors/` is in scope.
- **S2** A `let` or `var` inside a function, block, loop or switch passes.
- **S3** Mutations: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `set`, `add`, `delete`, `clear`, assignment, `++`, `--`, the `delete` operator and `Object.assign`.
- **S4** The match is by name in the same file. A function that declares the name in its body or parameters hides it; a value built with `Temporal` is immutable.

<!-- src: packages/biome-config/preset.jsonc:59-70, packages/biome-config/plugins/no-module-state.grit:50-62, packages/biome-config/plugins/no-module-state.grit:63-88, packages/biome-config/plugins/no-module-state.grit:89-93 -->

## Settings and limits

The mutation methods are the twelve listed under S3.

<!-- src: packages/biome-config/plugins/no-module-state.grit:65-78 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
