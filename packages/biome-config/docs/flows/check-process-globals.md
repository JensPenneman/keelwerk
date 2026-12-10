# Check process globals

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags `process.env`, the global `process` and assignment to a global, except in the two files that configure the deployment.

<!-- src: packages/biome-config/preset.jsonc:130-158, packages/biome-config/preset.jsonc:202-212 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a source file"])
  S1{"File is keelwerk.config.ts or the deployment file?"}
  S2{"Code reads process.env?"}
  S3{"Code uses the process global?"}
  S4{"Code assigns to a global?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: done"])
  E4(["E4: done"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4 ok
  class E1 neutral
```

## Endings

| End | Result          | When                                                                    | The caller receives                                                                              | Proved by                                                                                         |
| --- | --------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | A deployment file, or no process value read and no global assigned.     | No HTTP answer; Biome reports no diagnostic for this file.                                       | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | The code reads `process.env`.                                           | An error diagnostic from `lint/style/noProcessEnv`; the global `process` adds `noProcessGlobal`. | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E3  | `done`          | The code uses `process`, such as `process.cwd()`, without importing it. | An error diagnostic from `lint/correctness/noProcessGlobal`.                                     | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E4  | `done`          | The code assigns to a global such as `Object`.                          | An error diagnostic from `lint/suspicious/noGlobalAssign`.                                       | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/preset.jsonc:130, packages/biome-config/preset.jsonc:139, packages/biome-config/preset.jsonc:158, packages/biome-config/preset.jsonc:202-212, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** `**/keelwerk.config.ts` and the deployment file switch these three rules and the default-export rule off. `process.env`, `process.cwd()` and `Object = null` pass there.
- **S2** `import process from 'node:process'` makes `process.cwd()` pass.

<!-- src: packages/biome-config/preset.jsonc:202-212, packages/biome-config/plugins/fixtures/process-globals/src/ok.ts:1-4 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/preset.jsonc:122-172 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
