# Render the manifest text

<!-- page: template=flow-page/1 head=a1eff492 -->

The renderer turns a scanned module into the text of `module.generated.ts`: sorted imports, the module literal and the typed export.

<!-- src: packages/core/src/manifest/render-module-manifest.ts:180-185, packages/core/src/manifest/render-module-manifest.ts:213-222 -->

Reached from: [Build the manifest](build-the-manifest.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A scanned module is rendered"])
  S1["Derive the names from the module id"]
  S2["Alias the names that clash"]
  S3["Write the sorted imports"]
  S4["Build the mount tree"]
  S5["Sort the sections"]
  S6{"A migrations directory beside src?"}
  S7["Add the migrations URL"]
  S8{"The module has parts or a migrations directory?"}
  S9["Write the literal over several lines"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S8
  S8 -->|"no"| E1
  S8 -->|"yes"| S9
  S9 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The module has no parts and no migrations directory. | The text with an empty literal: `defineModule(<base>, {})` on one line. | [render-module-manifest.test.ts](../../packages/core/src/manifest/render-module-manifest.test.ts): "writes an empty literal for a module without parts" |
| E2 | `ok` | The module has parts, or a migrations directory. | The text with the imports, the literal and the typed export. Listing order does not change it. | [render-module-manifest.test.ts](../../packages/core/src/manifest/render-module-manifest.test.ts): "writes the golden manifest of the library fixture"; [render-module-manifest.test.ts](../../packages/core/src/manifest/render-module-manifest.test.ts): "does not depend on the order of the listing" |

<!-- src: packages/core/src/manifest/render-module-manifest.ts:209-211, packages/core/src/manifest/render-module-manifest.test.ts:159, packages/core/src/manifest/render-module-manifest.test.ts:66, packages/core/src/manifest/render-module-manifest.test.ts:79 -->

## Steps

- **S1** The module id gives `<camel id>` for the export, `<Pascal id>` for the type, `<camel id>Base` for the base import and `<camel id>Def` for the literal.
- **S2** A name is aliased when two parts export it or it equals a generated name. The alias joins the scope name, the owner and the export name in camel case, and adds the kind or a number when needed. Test: [render-module-manifest.test.ts](../../packages/core/src/manifest/render-module-manifest.test.ts): "aliases only the names that clash, in the form the auth fixture shows".
- **S3** One import per part, plus `./base.ts`, sorted segment by segment as the formatter sorts.
- **S4** The tree nests scope, section, owner and key. A schedule or fill is keyed by its file name and imported with its kind.
- **S5** Sections follow the fixed order listed below; scopes and every other level sort by code unit.
- **S6** A module with a `migrations/` directory beside `src/` records it.
- **S7** The key `migrations` takes the value `new URL('../migrations/', import.meta.url)`, after the sorted sections.
- **S8** A module without parts and without migrations gets the one-line empty literal.
- **S9** A section that fits in 100 columns stays on one line; a longer one breaks over lines.

The text ends with `export interface <Type> extends ModuleType<typeof <def>> {}` and `export const <name>: <Type> = <def>;`.

<!-- src: packages/core/src/manifest/render-module-manifest.ts:187-190, packages/core/src/manifest/render-module-manifest.ts:85-112, packages/core/src/manifest/render-module-manifest.ts:196-205, packages/core/src/manifest/render-module-manifest.ts:157-169, packages/core/src/manifest/render-module-manifest.ts:122-135, packages/core/src/manifest/render-module-manifest.ts:209, packages/core/src/manifest/render-module-manifest.ts:25, packages/core/src/manifest/render-module-manifest.ts:210-211, packages/core/src/manifest/render-module-manifest.ts:137-155, packages/core/src/manifest/render-module-manifest.ts:213-222, packages/core/src/manifest/render-module-manifest.test.ts:60, packages/core/src/manifest/render-module-manifest.test.ts:83, packages/core/src/manifest/render-module-manifest.test.ts:104, packages/core/src/manifest/render-module-manifest.test.ts:154, packages/core/src/manifest/render-module-manifest.test.ts:163, packages/core/src/manifest/render-module-manifest.test.ts:176 -->

## Settings and limits

- At most `100` columns on a line of the literal before it breaks.
- Section order: `actions`, `entityActions`, `policies`, `reactions`, `extensionPoints`, `services`, `topics`, `contributes`, `conditional`, `schedules`, `lifecycle`, `changes`, `effects`, `executors`.

<!-- src: packages/core/src/manifest/render-module-manifest.ts:8-24 -->

## Where to go next

- [Place the files of a module](place-the-files-of-a-module.md): the scan the text is written from.
- [Check a committed manifest](check-a-committed-manifest.md): the file against this text.
- [Write the manifest file](write-the-manifest-file.md): the file written from this text.
- [Build the manifest](build-the-manifest.md): the whole build.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
