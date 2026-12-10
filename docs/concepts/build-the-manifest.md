# Build the manifest

<!-- page: template=flow-page/1 head=a1eff492 -->

A module's manifest (`src/module.generated.ts`) is built from the file names under its `src/` directory: scanned, rendered as text, then checked or written.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:134-140, packages/core/src/manifest/render-module-manifest.ts:180-185, packages/core/src/manifest/check-module-manifest.ts:128-133, packages/core/src/manifest/write-module-manifest.ts:5-10 -->

Reached from: [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool builds a module manifest"])
  S1[["Place the files of a module"]]
  S2[["Render the manifest text"]]
  S3{"Compare or write?"}
  S4[["Check a committed manifest"]]
  S5[["Write the manifest file"]]
  E1(["E1: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"compare"| S4
  S3 -->|"write"| S5
  S4 --> E1
  S5 --> E1
  click S1 href "place-the-files-of-a-module.md"
  click S2 href "render-the-manifest-text.md"
  click S4 href "check-a-committed-manifest.md"
  click S5 href "write-the-manifest-file.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S1,S2,S4,S5 link
```

Links in the diagram: [Place the files of a module](place-the-files-of-a-module.md), [Render the manifest text](render-the-manifest-text.md), [Check a committed manifest](check-a-committed-manifest.md), [Write the manifest file](write-the-manifest-file.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The manifest text is rendered and then compared with the committed file or written to it. | Either a check result (`current` and `problems`) or whether the file was written. The pages linked above hold the endings of each part. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "passes on a manifest written from the same directories" |

<!-- src: packages/core/src/manifest/check-module-manifest.ts:121-126, packages/core/src/manifest/write-module-manifest.ts:10, packages/core/src/manifest/check-module-manifest.test.ts:47 -->

## Steps

- **S1** The scan reads a list of paths relative to `src/` and returns the parts the file names mount, and the files no convention places.
- **S2** The renderer turns the scan result into the text of `module.generated.ts`: imports, the module literal and the typed export.
- **S3** The check compares a committed file with the text; the write replaces the file only when the content differs.
- **S4** The check returns `current` and one line per difference, naming the module and the part.
- **S5** The write goes through a temporary file and a rename, so the type checker never sees a half-written manifest.

The directories map to sections of the module literal as follows.

<!-- table:mount-conventions package=core (written by pnpm docs:tables) -->

| Directory | Part kind | Section | Section for a file in an owner subdirectory | Export name adds |
|---|---|---|---|---|
| `actions` | action | `actions` | `entityActions` | none |
| `policies` | policy | `policies` | `policies` | none |
| `reactions` | reaction | `reactions` | none | none |
| `services` | service | `services` | none | none |
| `topics` | topic | `topics` | none | none |
| `schedules` | schedule | `schedules` | none | `Schedule` |
| `lifecycle` | lifecycle hook | `lifecycle` | none | none |
| `versions` | version change | `changes` | none | none |
| `effects` | effect | `effects` | none | none |
| `executors` | executor | `executors` | none | none |
| `fills` | fill | `extensionPoints` | none | `Fill` |

<!-- src: packages/core/src/manifest/part-conventions.ts:32-132 -->

<!-- table:end -->

The `fills` directory is read only inside a `contributions/<name>/` or `conditional/<name>/` directory. `actions`, `policies` and `reactions` are read there too; the other directories are read only directly under `src/`.

<!-- src: packages/core/src/manifest/part-conventions.ts:32-132, packages/core/src/manifest/scan-module-directory.ts:16-20 -->

## Settings and limits

- No setting is read. The renderer breaks a section of the literal across lines when it exceeds `100` columns.
- The module literal lists its sections in a fixed order, see [Render the manifest text](render-the-manifest-text.md).

<!-- src: packages/core/src/manifest/render-module-manifest.ts:8-24 -->

## Where to go next

- [Place the files of a module](place-the-files-of-a-module.md): which file mounts where.
- [Render the manifest text](render-the-manifest-text.md): the text of the manifest.
- [Check a committed manifest](check-a-committed-manifest.md): the committed file against the text.
- [Write the manifest file](write-the-manifest-file.md): the replacement of the file.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
