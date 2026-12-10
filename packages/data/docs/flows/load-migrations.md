# Load migrations

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool reads the migration tracks of a module package from disk: each track's snapshot and its files in id order.

<!-- src: packages/data/src/migrations/load-migrations.ts:68-84 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Order tracks](order-tracks.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool loads module migrations"])
  S1{"The migrations directory exists?"}
  S2["List the track directories"]
  S3{"A file exports its migration?"}
  S4{"File id and track match its place?"}
  S5{"Snapshot file is readable?"}
  E1(["E1: ok 200"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: passed through"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E5 ok
  class E2,E3,E4 err
```

## Endings

| End | Result            | When                                                   | The caller receives                                                                                               | Proved by                                                                                                                                    |
| --- | ----------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`              | The migrations directory cannot be read.               | An empty list: a module without a directory has no tracks.                                                        | [personal-and-formats.test.ts](../../test/migrations/personal-and-formats.test.ts): "a rendered file loads back from disk with its snapshot" |
| E2  | `core.validation` | A file does not export `migration`.                    | 422, a `KeelwerkError` of kind `validation`: the track directory and file "does not export `migration`".          | `packages/data/src/migrations/load-migrations.ts:33-35`                                                                                      |
| E3  | `core.validation` | A file's id or track differs from its place.           | 422, a `KeelwerkError` of kind `validation`: the file "declares" its track and id, "expected" those of its place. | [personal-and-formats.test.ts](../../test/migrations/personal-and-formats.test.ts): "a file whose id does not match its name is refused"     |
| E4  | `passed through`  | The snapshot file exists and cannot be read or parsed. | The error of the read or of `parseSnapshot`; a missing snapshot is not an error.                                  | [personal-and-formats.test.ts](../../test/migrations/personal-and-formats.test.ts): "another format is refused"                              |
| E5  | `ok`              | Every track loads.                                     | The list of tracks, each with `track`, `snapshot` (`null` before its first file) and `files` in id order.         | [personal-and-formats.test.ts](../../test/migrations/personal-and-formats.test.ts): "a rendered file loads back from disk with its snapshot" |

<!-- src: packages/data/src/migrations/load-migrations.ts:9-16, packages/data/src/migrations/load-migrations.ts:28-50, packages/data/src/migrations/load-migrations.ts:72-83, packages/data/test/migrations/personal-and-formats.test.ts:151, packages/data/test/migrations/personal-and-formats.test.ts:162, packages/data/test/migrations/personal-and-formats.test.ts:180 -->

## Steps

- **S1** Any error while reading the directory counts as absent.
- **S2** Directories are sorted by name. A directory named `own`, `to-<target>` or `when-<modules>` is a track; any other directory is skipped.
- **S3** Files are named `NNNN-<name>` with `.ts` or `.js`; declaration files are skipped. Each is imported and must export `migration`.
- **S4** The id must equal the file name and the track must equal the one of the directory.
- **S5** A missing `snapshot.json` gives a `null` snapshot; any other read error passes through.

<!-- src: packages/data/src/migrations/load-migrations.ts:7-50, packages/data/src/migrations/load-migrations.ts:72-83 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/migrations/load-migrations.ts:7-50, packages/data/src/migrations/load-migrations.ts:72-83 -->

## Where to go next

- [Order tracks](order-tracks.md): the run order of the loaded tracks.
- [Apply pending migrations](apply-pending-migrations.md): applies the loaded files.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
