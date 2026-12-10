# @keelwerk/biome-config

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=biome-config (written by pnpm docs:tables) -->

| Category              | On npm | Needs | Works with |
| --------------------- | ------ | ----- | ---------- |
| ✚ Clients and tooling | yes    | none  | none       |

<!-- table:end -->

The Biome preset of keelwerk projects. Biome is the formatter and linter for JavaScript and TypeScript; the preset gives it formatter and linter settings, path rules and eleven GritQL plugins (small pattern-based lint rules) that enforce the framework's module rules.

<!-- src: packages/biome-config/package.json:4, packages/biome-config/preset.jsonc:1-326 -->

## Why use it

- Each plugin has fixture files, and a test fails when a plugin has no fixture directory.
- Each fixture's diagnostics must equal its expected-diagnostic comments, so a rule that stops flagging fails the suite.
- Each fixture has at least one flagged file and at least one passing file.
- A source or test file over 300 non-blank lines fails the line limit.

<!-- src: packages/biome-config/test/plugins.test.ts:122-128, packages/biome-config/test/plugins.test.ts:137-147, packages/biome-config/test/plugins.test.ts:201-203 -->

## What it adds

### Entry points

<!-- table:entry-points package=biome-config (written by pnpm docs:tables) -->

| Import                                                     | Main exports                             | What they give you                                                              |
| ---------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------- |
| `@keelwerk/biome-config/biome`                             | `preset.jsonc`                           | Formatter and linter settings, path overrides, and the eleven plugins they run. |
| `@keelwerk/biome-config/plugins/as-system-reason`          | `plugins/as-system-reason.grit`          | Flags `system()` calls without a reason.                                        |
| `@keelwerk/biome-config/plugins/error-code-format`         | `plugins/error-code-format.grit`         | Flags error codes that do not match `<module>.<snake_case>`.                    |
| `@keelwerk/biome-config/plugins/named-module-types`        | `plugins/named-module-types.grit`        | Flags exported module, base and app values without a named type.                |
| `@keelwerk/biome-config/plugins/no-await-in-parts`         | `plugins/no-await-in-parts.grit`         | Flags `await` and async code in pure parts.                                     |
| `@keelwerk/biome-config/plugins/no-import-effects`         | `plugins/no-import-effects.grit`         | Flags bare imports and top-level effects in `src/`.                             |
| `@keelwerk/biome-config/plugins/no-module-state`           | `plugins/no-module-state.grit`           | Flags top-level `let` and `var`, and mutation of a top-level binding.           |
| `@keelwerk/biome-config/plugins/no-null-in-conditions`     | `plugins/no-null-in-conditions.grit`     | Flags a literal `null` in a rule's `where` or `check`.                          |
| `@keelwerk/biome-config/plugins/no-selection-augmentation` | `plugins/no-selection-augmentation.grit` | Flags `declare module '@keelwerk/...'` and `declare global`.                    |
| `@keelwerk/biome-config/plugins/one-export`                | `plugins/one-export.grit`                | Flags a second exported value in a file.                                        |
| `@keelwerk/biome-config/plugins/pure-parts`                | `plugins/pure-parts.grit`                | Flags clocks, randomness, timers, `fetch` and `crypto` in pure parts.           |
| `@keelwerk/biome-config/plugins/wiring-only-assembly`      | `plugins/wiring-only-assembly.grit`      | Flags functions in `base.ts`, `app.ts` and `modules.ts`.                        |

<!-- table:end -->

<!-- src: packages/biome-config/package.json:12-19, packages/biome-config/preset.jsonc:1-16, packages/biome-config/preset.jsonc:17-120, packages/biome-config/plugins/as-system-reason.grit:3-15, packages/biome-config/plugins/error-code-format.grit:4-14, packages/biome-config/plugins/named-module-types.grit:26-41, packages/biome-config/plugins/no-await-in-parts.grit:3-27, packages/biome-config/plugins/no-import-effects.grit:4-22, packages/biome-config/plugins/no-module-state.grit:49-94, packages/biome-config/plugins/no-null-in-conditions.grit:15-28, packages/biome-config/plugins/no-selection-augmentation.grit:4-11, packages/biome-config/plugins/one-export.grit:40-47, packages/biome-config/plugins/pure-parts.grit:6-59, packages/biome-config/plugins/wiring-only-assembly.grit:3-16 -->

### Commands

This package ships no command.

<!-- src: packages/biome-config/package.json:1-27 -->

### Other parts

This package ships no other part.

<!-- src: packages/biome-config/package.json:12-19 -->

## Use it

Install it with `pnpm add @keelwerk/biome-config`.

```json
{ "extends": ["@keelwerk/biome-config/biome"] }
```

- Biome is a peer dependency (`@biomejs/biome`), so the project installs it itself; the package needs no other package.
- The plugins resolve from the preset file, so a project that extends the preset adds no plugin paths.
- Path rules apply only where the workspace has the folders they name: `packages/module-*`, `modules/*`, `apps/*`, `packages/transport-*` and `packages/core`.
- In module packages the preset restricts imports of database drivers, adapters, transports and `@keelwerk/data`; `src/executors/` may also import Node modules.

<!-- src: packages/biome-config/README.md:5-7, packages/biome-config/package.json:20-22, packages/biome-config/preset.jsonc:13-19, packages/biome-config/preset.jsonc:222-321 -->

## Flows

<!-- table:flows package=biome-config (written by pnpm docs:tables) -->

| Flow                                                                                     | Starts when                                         | Endings    |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------- |
| [Lint a file](docs/flows/lint-a-file.md)                                                 | Biome lints a file                                  | 1: 1 other |
| [Check a system reason](docs/flows/check-a-system-reason.md)                             | Biome lints a file that calls system()              | 2: 2 other |
| [Check an error code format](docs/flows/check-an-error-code-format.md)                   | Biome lints a file that calls defineError           | 3: 3 other |
| [Check named module types](docs/flows/check-named-module-types.md)                       | Biome lints an assembly file or a test              | 2: 2 other |
| [Check pure parts for await](docs/flows/check-pure-parts-for-await.md)                   | Biome lints a module source file                    | 2: 2 other |
| [Check a file for import effects](docs/flows/check-a-file-for-import-effects.md)         | Biome lints a source file                           | 2: 2 other |
| [Check module state](docs/flows/check-module-state.md)                                   | Biome lints a module source file                    | 3: 3 other |
| [Check null in conditions](docs/flows/check-null-in-conditions.md)                       | Biome lints a module source file                    | 2: 2 other |
| [Check type augmentation](docs/flows/check-type-augmentation.md)                         | Biome lints a module source file                    | 2: 2 other |
| [Check one export per file](docs/flows/check-one-export-per-file.md)                     | Biome lints a source file                           | 2: 2 other |
| [Check pure parts for platform calls](docs/flows/check-pure-parts-for-platform-calls.md) | Biome lints a module source file                    | 2: 2 other |
| [Check assembly files for functions](docs/flows/check-assembly-files-for-functions.md)   | Biome lints an assembly file                        | 2: 2 other |
| [Check restricted imports](docs/flows/check-restricted-imports.md)                       | Biome lints a module, transport or core source file | 5: 5 other |
| [Check process globals](docs/flows/check-process-globals.md)                             | Biome lints a source file                           | 4: 4 other |
| [Check the file length](docs/flows/check-the-file-length.md)                             | Biome lints a source or test file                   | 2: 2 other |

<!-- table:end -->

Biome starts each lint run; the preset supplies the settings and the plugins that run in it. [Lint a file](docs/flows/lint-a-file.md) is the whole run, and each check has a page of its own. [Biome preset flows](docs/flows/README.md) maps them.

<!-- src: packages/biome-config/package.json:12-19, packages/biome-config/preset.jsonc:13-16 -->

## Error codes

This package declares no error codes. The problems its rules flag are listed in the Entry points table above.

<!-- src: packages/biome-config/package.json:12-19, packages/biome-config/plugins/as-system-reason.grit:3-15 -->

<!-- table:error-codes package=biome-config (written by pnpm docs:tables) -->

| Code | HTTP | When | Flows |
| ---- | ---- | ---- | ----- |
| none | none | none | none  |

<!-- table:end -->

## Settings and limits

### Settings

This package has no settings.

<!-- src: packages/biome-config/package.json:12-15 -->

### Fixed limits

| Limit                    | Value         | Applies to                                                                                                         |
| ------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| Non-blank lines per file | `300`         | Source and test files that the overrides in `preset.jsonc` do not exempt from `lint/style/noExcessiveLinesPerFile` |
| Line width               | `100` columns | Every file Biome formats with the preset                                                                           |

<!-- src: packages/biome-config/preset.jsonc:3-6, packages/biome-config/preset.jsonc:152-155 -->

## Related packages

<!-- table:related package=biome-config (written by pnpm docs:tables) -->

| Package | Relation | What it adds here |
| ------- | -------- | ----------------- |
| none    | none     | none              |

<!-- table:end -->
