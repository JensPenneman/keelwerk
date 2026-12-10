# Place the files of a module

<!-- page: template=flow-page/1 head=a1eff492 -->

The scan reads the file names under a module's `src/` and says which part file mounts where, which files it ignores, and which it cannot place.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:134-146, packages/core/src/manifest/scan-module-directory.ts:62-87 -->

Reached from: [Build the manifest](build-the-manifest.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A file path reaches the scan"])
  S1{"A source file, not a test?"}
  S2{"Directly under src?"}
  S3{"A root file?"}
  S4{"A declaration directory?"}
  S5{"Under contributions or conditional?"}
  S6{"Declaration name in kebab-case?"}
  S7{"The entry file of the declaration?"}
  S8{"A convention for the directory?"}
  S9{"Under executors/lib?"}
  S10{"Nested deeper than one owner?"}
  S11{"Names in kebab-case?"}
  S12[["Refuse two parts for one mount"]]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 -->|"yes"| E1
  S3 -->|"no"| E2
  S4 -->|"yes"| E1
  S4 -->|"no"| S5
  S5 -->|"yes"| S6
  S5 -->|"no"| S8
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"yes"| E1
  S7 -->|"no"| S8
  S8 -->|"no"| E4
  S8 -->|"yes"| S9
  S9 -->|"yes"| E1
  S9 -->|"no"| S10
  S10 -->|"yes"| E5
  S10 -->|"no"| S11
  S11 -->|"no"| E6
  S11 -->|"yes"| S12
  S12 --> E7
  click S12 href "refuse-two-parts-for-one-mount.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 ok
  class S12 link
```

Links in the diagram: [Refuse two parts for one mount](refuse-two-parts-for-one-mount.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The file is not a source file or is a test, a root file, a declaration file, an entry file of a declaration, or under `executors/lib`. | The file is left out: it is in neither list. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "ignores declarations, libraries, tests and non-source files" |
| E2 | `ok` | A file sits directly under `src/` and is not `base.ts`, `config.ts` or `module.generated.ts`. | The file is returned as unplaced with the reason `no convention places a file here`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "reports a file the conventions cannot place" |
| E3 | `ok` | A file under `contributions` or `conditional` has no declaration directory, or its name is not kebab-case. | Unplaced with a reason that begins `a declaration directory is kebab-case`. | none |
| E4 | `ok` | No convention reads the directory, directly or inside the declaration. | Unplaced with the reason `no convention places a file in this directory`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "reports a file the conventions cannot place" |
| E5 | `ok` | The path nests deeper than one owner directory, or an owner directory sits where no owned section exists. | Unplaced with the reason `this directory is nested deeper than the conventions read`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "reports a file the conventions cannot place" |
| E6 | `ok` | The file name or the owner directory name is not kebab-case. | Unplaced with a reason that begins `a file and a directory name are kebab-case`. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "reports a file the conventions cannot place" |
| E7 | `continues` | The file passes every check and becomes a part. | A part with `path`, `kind`, `scope`, `section`, `owner`, `key` and `exportName`; it goes on to the check for a second mount. | [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "places an action, an entity action and a rule by their paths"; [scan-module-directory.test.ts](../../packages/core/src/manifest/scan-module-directory.test.ts): "reads a contribution and a conditional directory under the declaration key" |

<!-- src: packages/core/src/manifest/scan-module-directory.ts:22-24, packages/core/src/manifest/scan-module-directory.ts:66-69, packages/core/src/manifest/scan-module-directory.ts:73-76, packages/core/src/manifest/scan-module-directory.ts:36-59, packages/core/src/manifest/scan-module-directory.test.ts:5, packages/core/src/manifest/scan-module-directory.test.ts:21, packages/core/src/manifest/scan-module-directory.test.ts:36, packages/core/src/manifest/scan-module-directory.test.ts:53 -->

## Steps

- **S1** A path is a source file when it ends in `.ts` and not in `.test.ts`, `.test-d.ts` or `.d.ts`. The files are sorted by code unit first, so the order of the list never shows.
- **S2** The path is split at `/`. One segment means a file directly under `src/`.
- **S3** `base.ts`, `config.ts` and `module.generated.ts` are the module's own files and are left out.
- **S4** Files in `entities`, `errors`, `extension-points`, `flags`, `lib`, `shapes` and `streams` are declarations, not parts, and are left out.
- **S5** `contributions` and `conditional` hold one directory per declaration; the files inside it are read as if they sat under `src/`, with that declaration as their scope.
- **S6** The declaration directory name is kebab-case, such as `to-accounts`. Its key is the camel case of the name.
- **S7** The file `contribution.ts` or `condition.ts` that sits at the top of a declaration directory is the declaration itself and is left out.
- **S8** The convention table of [Build the manifest](build-the-manifest.md) picks the directory; a directory read only in a scope or only directly is matched by where the file sits.
- **S9** A file below `executors/lib` is a helper and is left out.
- **S10** A file may sit directly in the directory or in one owner subdirectory. An owner subdirectory is read only where the table names a section for it.
- **S11** The file name and the owner name match `[a-z][a-z0-9]*(-[a-z0-9]+)*`. The key is the camel case of the file name; the export name adds `Schedule` or `Fill` where the table says so.
- **S12** The part is checked for a second mount, see [Refuse two parts for one mount](refuse-two-parts-for-one-mount.md).

<!-- src: packages/core/src/manifest/scan-module-directory.ts:22-24, packages/core/src/manifest/scan-module-directory.ts:145, packages/core/src/manifest/scan-module-directory.ts:6-20, packages/core/src/manifest/scan-module-directory.ts:5, packages/core/src/manifest/scan-module-directory.ts:36-59, packages/core/src/manifest/scan-module-directory.ts:73-81, packages/core/src/manifest/mount-key.ts:14-17 -->

## Settings and limits

- A file name is kebab-case: `[a-z][a-z0-9]*(-[a-z0-9]+)*`.
- At most one owner directory between a part directory and its file.

<!-- src: packages/core/src/manifest/scan-module-directory.ts:5, packages/core/src/manifest/scan-module-directory.ts:42-46 -->

## Where to go next

- [Refuse two parts for one mount](refuse-two-parts-for-one-mount.md): the parts that pass.
- [Render the manifest text](render-the-manifest-text.md): the text written from the scan.
- [Build the manifest](build-the-manifest.md): the whole build, with the convention table.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
