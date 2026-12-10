# Check pure parts for await

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags `await`, async functions, async methods and `for await` in the pure parts of a module.

<!-- src: packages/biome-config/plugins/no-await-in-parts.grit:1-27 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module source file"])
  S1{"File in module or app source, not executors?"}
  S2{"Await, async code or for await?"}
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

| End | Result          | When                                                                                   | The caller receives                                                                  | Proved by                                                                                         |
| --- | --------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is outside the scope, in `src/executors/`, or holds no `await` or async code. | No HTTP answer; Biome reports no diagnostic for this file.                           | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | The file holds `await`, an async function, arrow or method, or `for await`.            | An error diagnostic on that code, such as "no-await-in-parts: await in a pure part." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/no-await-in-parts.grit:3-27, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on module and app `src/`, except `src/executors/`, generated files and tests.
- **S2** Each form has its own message, which names the fix: `yield*`, a plain function or `src/executors/`. A method or name spelled `async` is not flagged.

<!-- src: packages/biome-config/preset.jsonc:71-83, packages/biome-config/plugins/no-await-in-parts.grit:5-26 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/no-await-in-parts.grit:3-27 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
