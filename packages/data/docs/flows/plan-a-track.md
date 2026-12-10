# Plan a track

<!-- page: template=flow-page/1 head=a1eff492 -->

A planner turns the change between a track's previous and desired snapshot into migration files and the snapshot that follows them.

<!-- src: packages/data/src/migrations/plan-track.ts:35-56 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Diff two snapshots](diff-two-snapshots.md).

## Diagram

```mermaid
flowchart TD
  START(["A planner plans a track"])
  S1[["Diff two snapshots"]]
  S2{"Any step or rename found?"}
  S3["Split the steps into files"]
  S4["Record the renames in the snapshot"]
  E1(["E1: passed through"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"refused"| E1
  S1 -->|"diff"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> E3
  click S1 href "diff-two-snapshots.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
  class S1 link
```

Links in the diagram: [Diff two snapshots](diff-two-snapshots.md).

## Endings

| End | Result           | When                                                    | The caller receives                                                                                    | Proved by                                                                                                                                                           |
| --- | ---------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The diff refuses the change, for example a changed tag. | The error of the diff page; no file is planned.                                                        | [diff-snapshots.test.ts](../../test/migrations/diff-snapshots.test.ts): "a changed tag is refused with the tag to pin"                                              |
| E2  | `ok`             | The diff has no step and no rename.                     | `null`; no file is planned.                                                                            | `packages/data/src/migrations/plan-track.ts:37`                                                                                                                     |
| E3  | `ok`             | The diff has steps or renames.                          | The plan: the files and the next snapshot, whose version is the last version plus the number of files. | [history-and-contract.test.ts](../../test/migrations/history-and-contract.test.ts): "contract steps wait for the flag and for every live process to run this build" |

<!-- src: packages/data/src/migrations/plan-track.ts:35-56, packages/data/test/migrations/history-and-contract.test.ts:120 -->

## Steps

- **S1** `diffSnapshots` takes the previous snapshot, the desired one and the answers to rename questions.
- **S2** The plan is empty when there is neither.
- **S3** A file of expand steps is named `NNNN-<name>`, with the renames, when it has expand steps or renames. A file of contract steps is named `NNNN-<name>-contract` and follows it. The number is the previous version plus one for each file.
- **S4** The renames are recorded on each entity of the snapshot that exists.

<!-- src: packages/data/src/migrations/plan-track.ts:36-55 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/migrations/plan-track.ts:36-55 -->

## Where to go next

- [Diff two snapshots](diff-two-snapshots.md): the diff this flow runs first.
- [Apply pending migrations](apply-pending-migrations.md): applies the planned files.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
