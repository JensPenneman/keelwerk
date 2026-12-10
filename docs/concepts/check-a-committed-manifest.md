# Check a committed manifest

<!-- page: template=flow-page/1 head=a1eff492 -->

`checkModuleManifest` compares the committed manifest with the text the directories imply and names each difference by module and part.

<!-- src: packages/core/src/manifest/check-module-manifest.ts:128-133 -->

Reached from: [Build the manifest](build-the-manifest.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool checks a manifest file"])
  S1{"The file can be read?"}
  S2{"The file exists?"}
  S3{"The text equals the expected text?"}
  S4["Read the mounts of both texts"]
  S5{"A removed and an added mount of one kind?"}
  S6{"A mount only on one side?"}
  S7{"A mount with another source file?"}
  E1(["E1: passed through"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"yes"| E6
  S7 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 neutral
  class E2,E3,E4,E5,E6,E7 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | Reading the file fails for a reason other than a missing file. | The file system error, unchanged. | none |
| E2 | `ok` | The file does not exist. | `current` is `false`; one problem: `<id>: <path> does not exist; run keelwerk generate`. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "fails on a hand edit that moves no mount, and on a missing file" |
| E3 | `ok` | The committed text equals the expected text. | `current` is `true` and `problems` is empty. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "passes on a manifest written from the same directories" |
| E4 | `ok` | Exactly one mount of a kind is removed and exactly one of that kind is added. | `current` is `false`; a problem `<id>: <ref> is now <ref> (<file> is now <file>)`. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "names the module and the changed reference when an action file moves" |
| E5 | `ok` | A mount exists only in the committed text or only in the expected text, and was not paired. | `current` is `false`; `<ref> (<file>) is no longer mounted` or `<ref> (<file>) is not mounted yet`. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "names a part that is no longer mounted and one that is not mounted yet" |
| E6 | `ok` | A mount is on both sides but comes from another file. | `current` is `false`; `<ref> comes from <file>, not <file>`. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "names a part whose file name changed under the same key position" |
| E7 | `ok` | The texts differ but no mount differs, such as a changed header or a hand edit. | `current` is `false`; one problem: `<id>: <path> differs from the text its directories imply; run keelwerk generate`. | [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "fails on a hand edit that moves no mount, and on a missing file"; [check-module-manifest.test.ts](../../packages/core/src/manifest/check-module-manifest.test.ts): "reports a manifest whose header still names a generator version" |

<!-- src: packages/core/src/manifest/check-module-manifest.ts:138-141, packages/core/src/manifest/check-module-manifest.ts:142-144, packages/core/src/manifest/check-module-manifest.ts:145-147, packages/core/src/manifest/check-module-manifest.ts:91-101, packages/core/src/manifest/check-module-manifest.ts:102-111, packages/core/src/manifest/check-module-manifest.ts:112-117, packages/core/src/manifest/check-module-manifest.ts:148-154, packages/core/src/manifest/check-module-manifest.test.ts:47, packages/core/src/manifest/check-module-manifest.test.ts:55, packages/core/src/manifest/check-module-manifest.test.ts:69, packages/core/src/manifest/check-module-manifest.test.ts:83, packages/core/src/manifest/check-module-manifest.test.ts:98, packages/core/src/manifest/check-module-manifest.test.ts:111 -->

## Steps

- **S1** The file is read as UTF-8. Only a missing file is expected; any other read error leaves the check.
- **S2** A missing file is a result, not an error.
- **S3** An exact match ends the check at once.
- **S4** Each text is read from the `defineModule(<base>, { ... })` literal into pairs of mount path and source file, through the imports.
- **S5** A removed mount pairs with an added one only when each is the only one of its kind (an entity action counts as an action). A pair names the old and the new reference.
- **S6** An unpaired removed mount is `no longer mounted`; an unpaired added mount is `not mounted yet`.
- **S7** A mount on both sides whose source file differs is reported with both files. When no problem was found, the generic `differs` line is the only one.

<!-- src: packages/core/src/manifest/check-module-manifest.ts:138-141, packages/core/src/manifest/check-module-manifest.ts:145-147, packages/core/src/manifest/check-module-manifest.ts:41-55, packages/core/src/manifest/check-module-manifest.ts:88-101, packages/core/src/manifest/check-module-manifest.ts:102-117, packages/core/src/manifest/check-module-manifest.ts:149-153, packages/core/src/manifest/check-module-manifest.ts:73-78 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/manifest/check-module-manifest.ts:133-155 -->

## Where to go next

- [Render the manifest text](render-the-manifest-text.md): the expected text.
- [Write the manifest file](write-the-manifest-file.md): replace the file with the expected text.
- [Build the manifest](build-the-manifest.md): the whole build.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
