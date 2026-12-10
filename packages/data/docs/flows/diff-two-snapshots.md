# Diff two snapshots

<!-- page: template=flow-page/1 head=a1eff492 -->

A planner computes the neutral migration steps that turn a track's previous snapshot into the next one, and the renames among them.

<!-- src: packages/data/src/migrations/diff-snapshots.ts:109-224 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Plan a track](plan-a-track.md).

## Diagram

```mermaid
flowchart TD
  START(["A planner diffs two snapshots"])
  S1{"No field changed its tag?"}
  S2["Ask about renames"]
  S3["Compare tables, columns, indexes, keys"]
  S4["Order the steps"]
  E1(["E1: core.validation 422"])
  E2(["E2: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result            | When                        | The caller receives                                                                                                                        | Proved by                                                                                                                                                                                                                                                       |
| --- | ----------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.validation` | A field changed its tag.    | 422, a `KeelwerkError` of kind `validation`: the entity and field "changed its tag" from one to the other, and it says to pin the old tag. | [diff-snapshots.test.ts](../../test/migrations/diff-snapshots.test.ts): "a changed tag is refused with the tag to pin"                                                                                                                                          |
| E2  | `ok`              | The snapshots are compared. | The object `{ steps, renames }`; both are empty when nothing changed.                                                                      | [diff-snapshots.test.ts](../../test/migrations/diff-snapshots.test.ts): "an unchanged snapshot has no steps"; [diff-snapshots.test.ts](../../test/migrations/diff-snapshots.test.ts): "a first snapshot creates its table without foreign keys, then adds them" |

<!-- src: packages/data/src/migrations/diff-snapshots.ts:69-80, packages/data/src/migrations/diff-snapshots.ts:109-223, packages/data/test/migrations/diff-snapshots.test.ts:17, packages/data/test/migrations/diff-snapshots.test.ts:24, packages/data/test/migrations/diff-snapshots.test.ts:119 -->

## Steps

- **S1** A tag that differs from the previous snapshot's is refused.
- **S2** Each removed plain field is offered the added plain fields of the same kind in its entity, once each. A confirmed rename becomes a `copyColumn` step; a declined one is a drop and an add.
- **S3** A new table with a primary key is created without its foreign keys, which are added after. A new required column on an existing table is added nullable and tightened by a contract step. A changed column is altered, a changed index or key is dropped and created again, and a gone table with a primary key is dropped.
- **S4** The order is drops of changed indexes and keys, new tables, added columns, rename copies, altered columns, indexes, keys, merge state and last the drops.

<!-- src: packages/data/src/migrations/diff-snapshots.ts:42-67, packages/data/src/migrations/diff-snapshots.ts:114-223 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/migrations/diff-snapshots.ts:42-67, packages/data/src/migrations/diff-snapshots.ts:114-223 -->

## Where to go next

- [Plan a track](plan-a-track.md): the flow that splits these steps into files.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
