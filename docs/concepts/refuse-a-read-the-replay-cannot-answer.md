# Refuse a read the replay cannot answer

<!-- page: template=flow-page/1 head=a1eff492 -->

A re-decide reads rows as of a recorded position and refuses the reads that view cannot answer, reporting them as "cannot re-decide".

<!-- src: packages/core/src/replay/select-rows.ts:10-14, packages/core/src/replay/replay-unsupported.ts:3-7, packages/core/src/replay/as-of-unit.ts:29-40 -->

Reached from: [Replay events into rows](replay-events-into-rows.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A replayed handler reads rows"])
  S1{"Entity keeps transient change records?"}
  S2{"Page uses a cursor or last?"}
  S3["Filter rows by archive state and condition"]
  S4{"Condition holds a relation?"}
  S5["Sort with id last and take first rows"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unsupported` | The read names an entity whose change records retention purges, such as `core.commandReceipt`. | 422 with details `replay: unsupported`: "a decision that read" the entity "cannot be re-decided". | [as-of-unit.test.ts](../../packages/core/src/replay/as-of-unit.test.ts): "a positioned find of core.commandReceipt cannot be re-decided"; "so is every other read of it" |
| E2 | `core.unsupported` | The page asks for `position`, `after`, `before` or `last`. | 422 with details `replay: unsupported`: "An as-of read pages by `first` only." | `packages/core/src/replay/select-rows.ts:21-26` |
| E3 | `core.unsupported` | The condition holds a relation quantifier. | 422 with details `replay: unsupported`: "An as-of read does not evaluate relation conditions." | `packages/core/src/replay/select-rows.ts:35-37` |
| E4 | `continues` | The read is a plain filter, sort and `first` page. | No HTTP answer. The page of rows, its `pageInfo` and `total` when asked. | [redecide-state.test.ts](../../packages/testing/test/kernel/redecide-state.test.ts): "a redeemed ticket re-decides: the row is folded back from its change records" |

<!-- src: packages/core/src/replay/as-of-unit.ts:29-33, packages/core/src/replay/select-rows.ts:20-26, packages/core/src/replay/select-rows.ts:29-39, packages/core/src/replay/select-rows.ts:40-64, packages/core/src/replay/replay-unsupported.ts:8-15, packages/core/src/replay/as-of-unit.test.ts:21, packages/core/src/replay/as-of-unit.test.ts:29, packages/core/src/replay/select-rows.ts:21-26, packages/core/src/replay/select-rows.ts:35-37, packages/testing/test/kernel/redecide-state.test.ts:56 -->

## Steps

- **S1** `core.commandReceipt` is the stream type retention may purge. A positioned `find` and every other read of it is refused.
- **S2** A page may use only `first`; a `position`, an `after`, a `before` or a `last` is refused.
- **S3** Archived rows drop out unless `includeArchived` is set; the condition is evaluated on each row.
- **S4** The relation check runs inside the condition evaluation, so the first relation quantifier it meets is refused.
- **S5** Rows sort by the given keys with `id` ascending last, then the first `n` are kept.

<!-- src: packages/core/src/replay/transient-purge-types.ts:7, packages/core/src/replay/as-of-unit.ts:30-32, packages/core/src/replay/select-rows.ts:21-26, packages/core/src/replay/select-rows.ts:29-39, packages/core/src/replay/select-rows.ts:40-53 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/replay/select-rows.ts:15-65 -->

## Where to go next

- [Replay events into rows](replay-events-into-rows.md): the target and the prepare of the command.
- [Replay the inline reactions of a command](replay-the-inline-reactions-of-a-command.md): the reactions the command triggered.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
