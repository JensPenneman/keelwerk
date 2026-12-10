# Check a system reason

<!-- page: template=flow-page/1 head=a1eff492 -->

Biome flags every call to `system()` that gives no reason, because the reason goes into the audit log.

<!-- src: packages/biome-config/plugins/as-system-reason.grit:1-15 -->

Reached from: [Biome preset flows](README.md), [@keelwerk/biome-config](../../README.md), [Lint a file](lint-a-file.md).

## Diagram

```mermaid
flowchart TD
  START(["Biome lints a file that calls system()"])
  S1{"Call to system() without a reason?"}
  S2{"Reason empty or blank?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  START --> S1
  S1 -->|"no reason given"| E2
  S1 -->|"has an argument"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 neutral
```

## Endings

| End | Result          | When                                                         | The caller receives                                                                                              | Proved by                                                                                         |
| --- | --------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | Each `system()` call has a reason.                           | No HTTP answer; Biome reports no diagnostic for this file.                                                       | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |
| E2  | `done`          | `system()` has no argument, or its reason is empty or blank. | An error diagnostic on the call: "as-system-reason: system() needs a reason, which is written to the audit log." | [plugins.test.ts](../../test/plugins.test.ts): "flags exactly the expected diagnostics, per file" |

<!-- src: packages/biome-config/plugins/as-system-reason.grit:3-15, packages/biome-config/test/plugins.test.ts:137-141 -->

## Steps

- **S1** The plugin has no `includes`, so it checks every file Biome lints. `system()` with no argument is flagged at once.
- **S2** A reason that is `""`, `''`, an empty template or quote marks around blanks counts as empty. `system('nightly cleanup')` and `system(reason)` pass.

<!-- src: packages/biome-config/preset.jsonc:45, packages/biome-config/plugins/as-system-reason.grit:4-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/biome-config/plugins/as-system-reason.grit:3-15 -->

## Where to go next

- [Biome preset flows](README.md): every flow of this package.
- [@keelwerk/biome-config](../../README.md): what the package adds and how to use it.
