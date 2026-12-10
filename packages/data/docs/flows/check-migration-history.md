# Check migration history

<!-- page: template=flow-page/1 head=a1eff492 -->

A planner compares the applied history with the committed files of the active tracks and lists every file that changed or went missing.

<!-- src: packages/data/src/migrations/check-migration-history.ts:15-32 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Apply pending migrations](apply-pending-migrations.md).

## Diagram

```mermaid
flowchart TD
  START(["A planner checks the history"])
  S1["Read the applied rows"]
  S2{"The row's file exists?"}
  S3{"Checksum is the same?"}
  E1(["E1: ok 200"])
  E2(["E2: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                                       | The caller receives                                                                                                                                        | Proved by                                                                                                             |
| --- | ------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | Every applied row of the given tracks matches its file.    | An empty list.                                                                                                                                             | [apply-and-introspect.test.ts](../../test/migrations/apply-and-introspect.test.ts): "applying again changes nothing"  |
| E2  | `ok`   | At least one applied row has no file, or its file changed. | A list with one line for each problem: the track and id, then "was applied but its file is gone" or "changed after it was applied". The call never throws. | [history-and-contract.test.ts](../../test/migrations/history-and-contract.test.ts): "a changed applied file is drift" |

<!-- src: packages/data/src/migrations/check-migration-history.ts:20-31, packages/data/test/migrations/apply-and-introspect.test.ts:64, packages/data/test/migrations/history-and-contract.test.ts:100 -->

## Steps

- **S1** Only rows of the tracks given are read; rows of other tracks are inactive and stay unchecked.
- **S2** The file is found by its id in the track.
- **S3** The checksum of the file's steps is the SHA-256 of their canonical form; the row stores the one that was applied.

<!-- src: packages/data/src/migrations/check-migration-history.ts:20-31, packages/data/src/migrations/migration-checksum.ts:10-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/migrations/check-migration-history.ts:20-31, packages/data/src/migrations/migration-checksum.ts:10-12 -->

## Where to go next

- [Apply pending migrations](apply-pending-migrations.md): a problem here stops the apply.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
