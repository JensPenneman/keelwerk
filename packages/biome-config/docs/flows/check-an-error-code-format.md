# Check an error code format

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags a `defineError` code written as a literal that is not `<module>.<snake_case>`.

<!-- src: packages/biome-config/plugins/error-code-format.grit:1-14 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a file that calls defineError"])
  S1{"Code is a literal or a plain template?"}
  S2{"Code is module dot snake_case?"}
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 neutral
```

## Endings

| End | Result          | When                                                                            | The caller receives                                                                                                               | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The code is a variable, a call, or a template with a `${` substitution.         | No HTTP answer; Biome reports no diagnostic for this file.                                                                        | `packages/biome-config/plugins/error-code-format.grit:5-8`                                        |
| E2  | `nothing to do` | The code matches `<module>.<snake_case>`; the module part may hold hyphens.     | No HTTP answer; Biome reports no diagnostic for this file.                                                                        | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E3  | `done`          | A literal code fails the shape, such as `accounts.emailTaken` or `email_taken`. | An error diagnostic on the code: "error-code-format: an error code is <module>.<snake_case>, for example 'accounts.email_taken'." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/error-code-format.grit:5-13, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** Only a quoted string or a template without `${` is checked. The plugin has no `includes`, so every file Biome lints is in scope.
- **S2** The module part allows hyphens; after the dot come lower-case words joined by underscores. The plugin checks the shape only, not that the prefix is the declaring module.

<!-- src: packages/biome-config/preset.jsonc:84, packages/biome-config/plugins/error-code-format.grit:1-3, packages/biome-config/plugins/error-code-format.grit:9-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/error-code-format.grit:4-14 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
