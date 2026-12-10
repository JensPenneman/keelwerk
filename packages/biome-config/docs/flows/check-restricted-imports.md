# Check restricted imports

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags an import that a module, transport or core package must not make, by the rules of the preset.

<!-- src: packages/biome-config/preset.jsonc:222-324 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a module, transport or core source file"])
  S1{"Module source imports a driver, adapter or data?"}
  S2{"Module source outside executors uses node: or a network client?"}
  S3{"Transport source imports a module, adapter or data?"}
  S4{"Core source imports a workspace package?"}
  E1(["E1: done"])
  E2(["E2: done"])
  E3(["E3: done"])
  E4(["E4: done"])
  E5(["E5: nothing to do"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
  class E5 neutral
```

## Endings

| End | Result          | When                                                                                          | The caller receives                                                                                 | Proved by                                                                                         |
| --- | --------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `done`          | A module source imports a database driver, an adapter, a transport or `@keelwerk/data`.       | An error diagnostic from `noRestrictedImports`, with the message of the path or pattern rule.       | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | A module source outside `src/executors/` imports `node:*`, `undici`, `axios` or `nodemailer`. | An error diagnostic: `noNodejsModules` for `node:*`, or "Network access belongs in src/executors/." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E3  | `done`          | A transport source imports a module, adapter or data package.                                 | An error diagnostic: "Transports import only the core: they see the surface and the invoker."       | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E4  | `done`          | A core source imports any `@keelwerk/*` package.                                              | An error diagnostic: "The core imports nothing from the workspace."                                 | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E5  | `nothing to do` | The file is outside these folders, or its imports are allowed.                                | No HTTP answer; Biome reports no diagnostic for this file.                                          | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/preset.jsonc:222-250, packages/biome-config/preset.jsonc:251-282, packages/biome-config/preset.jsonc:283-303, packages/biome-config/preset.jsonc:304-324, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The rule covers `packages/module-*/src/**` and `modules/*/src/**`, `src/executors/` included, so a driver import in an executor is flagged too.
- **S2** The same two folders, except `src/executors/`, also get `noNodejsModules` and the three network clients. An executor may import `node:*`, `undici`, `axios` and `nodemailer`.
- **S3** The rule covers `packages/transport-*/src/**`.
- **S4** The rule covers `packages/core/src/**`. `node:*` imports in core, transport and library packages are not restricted.

<!-- src: packages/biome-config/preset.jsonc:225-249, packages/biome-config/preset.jsonc:253-281, packages/biome-config/preset.jsonc:285-302, packages/biome-config/preset.jsonc:306-322 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/preset.jsonc:222-324 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
