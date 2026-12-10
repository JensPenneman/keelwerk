# Write the manifest file

<!-- page: template=flow-page/1 head=a1eff492 -->

`writeModuleManifest` writes the manifest text through a temporary file and a rename, and only when the content differs.

<!-- src: packages/core/src/manifest/write-module-manifest.ts:5-10 -->

Reached from: [Build the manifest](build-the-manifest.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool writes a manifest file"])
  S1{"The current file can be read?"}
  S2{"The current text equals the new text?"}
  S3["Write a temporary file beside it"]
  S4{"The write and rename succeed?"}
  E1(["E1: passed through"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"no"| E4
  S4 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E4 neutral
  class E2,E3 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | Reading the current file fails for a reason other than a missing file. | The file system error, unchanged. | none |
| E2 | `ok` | The current text equals the new text. | `false`; the file is untouched and keeps its modification time. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "writes through a rename and leaves an unchanged file alone" |
| E3 | `ok` | The file is missing or its text differs, and the write succeeds. | `true`; the file holds the new text. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "writes through a rename and leaves an unchanged file alone"; [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "a rename of a manifest away is seen as missing" |
| E4 | `passed through` | Writing the temporary file or the rename fails. | The file system error, unchanged; the code does not remove the temporary file. | none |

<!-- src: packages/core/src/manifest/write-module-manifest.ts:11-14, packages/core/src/manifest/write-module-manifest.ts:15, packages/core/src/manifest/write-module-manifest.ts:16-19, packages/core/src/manifest/check-module-manifest.test.ts:124, packages/core/src/manifest/check-module-manifest.test.ts:137 -->

## Steps

- **S1** A missing file counts as no current text; any other read error leaves the call.
- **S2** Equal text writes nothing, so an unchanged manifest starts no watch cycle.
- **S3** The temporary file is named `<path>.<process id>.<random id>.tmp`.
- **S4** The rename replaces the manifest in one step, so the type checker and the editor never see half a file.

<!-- src: packages/core/src/manifest/write-module-manifest.ts:5-19 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/manifest/write-module-manifest.ts:10-20 -->

## Where to go next

- [Render the manifest text](render-the-manifest-text.md): the text to write.
- [Check a committed manifest](check-a-committed-manifest.md): compare the file without writing.
- [Build the manifest](build-the-manifest.md): the whole build.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
