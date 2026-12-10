# Order tracks

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool puts migration tracks in run order: own tracks follow their module dependencies, contributions and conditional parts follow the own tracks they need.

<!-- src: packages/data/src/migrations/order-tracks.ts:17-72 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Load migrations](load-migrations.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool orders tracks"])
  S1{"Every track id is valid?"}
  S2["Find what each track waits for"]
  S3{"A track is ready to run?"}
  S4["Take the first ranked ready track"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result              | When                                     | The caller receives                                              | Proved by                                                                                                                                                                                                                                                                                  |
| --- | ------------------- | ---------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `refused at set-up` | A track id does not have the track form. | A `TypeError`: the id "is not a track id".                       | [tracks.test.ts](../../test/migrations/tracks.test.ts): "an id parses back into its parts"                                                                                                                                                                                                 |
| E2  | `refused at set-up` | Tracks wait for each other.              | A `TypeError`: the tracks "wait for each other", with their ids. | [tracks.test.ts](../../test/migrations/tracks.test.ts): "an optional module that is not selected adds no edge, a cycle throws"                                                                                                                                                             |
| E3  | `ok`                | Every track is placed.                   | The track ids in run order.                                      | [tracks.test.ts](../../test/migrations/tracks.test.ts): "own tracks follow requires and optional, contributions and conditional parts come after theirs"; [tracks.test.ts](../../test/migrations/tracks.test.ts): "a dependency listed later still comes first, ties break by tuple order" |

<!-- src: packages/data/src/migrations/order-tracks.ts:23-71, packages/data/src/migrations/parse-track-id.ts:15-23, packages/data/test/migrations/tracks.test.ts:62, packages/data/test/migrations/tracks.test.ts:74, packages/data/test/migrations/tracks.test.ts:83 -->

## Steps

- **S1** A track id is a module, optionally `->target` and `[when,...]`. `parseTrackId` refuses anything else.
- **S2** An own track waits for the own tracks of the modules it requires or lists as optional, when those are selected. Any other track waits for the own tracks of its module, target and `when` modules.
- **S3** With none ready and tracks left, the order cannot go on.
- **S4** Ready tracks are ranked: own tracks first, then the module's place in the module list, then the track id. The chosen track is removed from every wait list.

<!-- src: packages/data/src/migrations/order-tracks.ts:21-71, packages/data/src/migrations/parse-track-id.ts:14-17 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/migrations/order-tracks.ts:21-71, packages/data/src/migrations/parse-track-id.ts:14-17 -->

## Where to go next

- [Load migrations](load-migrations.md): the tracks this flow orders.
- [Apply pending migrations](apply-pending-migrations.md): applies the files in this order.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
