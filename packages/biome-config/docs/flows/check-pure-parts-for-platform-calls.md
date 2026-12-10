# Check pure parts for platform calls

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags clocks, randomness, timers, `fetch`, `crypto` and a bare `yield` in the pure parts of a module.

<!-- src: packages/biome-config/plugins/pure-parts.grit:1-5 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module source file"])
  S1{"File in module or app source, not executors?"}
  S2{"Hidden clock, randomness, timer, network or bare yield?"}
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

| End | Result          | When                                                                                      | The caller receives                                                                                                   | Proved by                                                                                         |
| --- | --------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The file is outside the scope, in `src/executors/`, or uses only `ctx` and pure values.   | No HTTP answer; Biome reports no diagnostic for this file.                                                            | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | The file reads the clock, randomness, a timer, `fetch`, `crypto`, or uses a bare `yield`. | An error diagnostic with the member's message, such as "pure-parts: Date.now is a hidden clock. Use ctx.clock.now()." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/pure-parts.grit:6-60, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin runs on module and app `src/`, except `src/executors/`, generated files and tests.
- **S2** Matched members: `Temporal.Now`, `Date.now`, `new Date()`, `Date()`, `Math.random`, `performance.now`, `crypto.*`, `setTimeout`, `setInterval`, `queueMicrotask`, `fetch` and their `globalThis.` forms. `yield*` passes; a bare `yield` is flagged.

<!-- src: packages/biome-config/preset.jsonc:46-58, packages/biome-config/plugins/pure-parts.grit:6-59 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/pure-parts.grit:6-60 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
