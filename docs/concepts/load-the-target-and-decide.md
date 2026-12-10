# Load the target and decide

<!-- page: template=flow-page/1 head=a1eff492 -->

A command's unit loads the row an entity command targets, checks the expected version and runs the module's decision; a unique value already taken repeats the unit once.

<!-- src: packages/core/src/write-path/load-target.ts:36-72, packages/core/src/write-path/retry-unit.ts:26-41 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Write rows, events and reactions](write-rows-events-and-reactions.md).

## Diagram

```mermaid
flowchart TD
  START(["A command's unit opens"])
  S1{"Entity command names its target id?"}
  S2{"Target row found under the read plan?"}
  S3{"ifVersion absent or the row's version?"}
  S4["Run the module's decision"]
  S5{"A unique value is already taken?"}
  S6{"Unit already repeated once?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.version_mismatch 412"])
  E4(["E4: core.conflict 409"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| S6
  S5 -->|"no"| E5
  S6 -->|"no, repeat"| START
  S6 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | An entity command's input has no string `id` for its target. | 422: "An entity command needs the id of its target." | none |
| E2 | `core.not_found` | No row of the target id lies inside the caller's read plan. | 404 with the message `<entity> <id> does not exist`. | none |
| E3 | `core.version_mismatch` | `ifVersion` is a number that is not the row's version; the unit is never repeated for it. | 412: "The row is not at the version the request named.", with `ifVersion`, `entity` and `id` in the details. | none |
| E4 | `core.conflict` | A unique value is taken again by the repeat of the unit. | 409: "A unique value is already taken." | none |
| E5 | `continues` | The target loads, its version fits and the decision returns its writes. | No answer is sent; the call goes on to [Write rows, events and reactions](write-rows-events-and-reactions.md). | none |

<!-- src: packages/core/src/write-path/load-target.ts:43-45, packages/core/src/write-path/load-target.ts:61, packages/core/src/write-path/load-target.ts:63-70, packages/core/src/errors/unique-conflict.ts:8-16, packages/core/src/write-path/retry-unit.ts:36-41 -->

## Steps

- **S1** A command on an entity, such as a generated `update` or an entity action, names its target by `id`; other commands skip S1 to S3.
- **S2** The target is selected through the rules' plan for the call and locked where the adapter has row locks. A row outside the plan is not found.
- **S3** `ifVersion` is compared with the version of the row that was loaded.
- **S4** The module's `decide` receives the full row and returns its writes or refuses. Each refusal is an ending of that module's flow.
- **S5** An adapter marks the conflict of a unique index with `unique`; the write that meets it fails the unit.
- **S6** The command runner repeats the unit once, without waiting, so `decide` sees the committed row; a second violation answers the conflict.

<!-- src: packages/core/src/write-path/load-target.ts:36-72, packages/core/src/errors/unique-conflict.ts:3-16, packages/core/src/write-path/retry-unit.ts:26-41, packages/core/src/write-path/run-command.ts:85-93 -->

## Settings and limits

- One repeat of a unit for a unique value already taken, with no wait; per command.

<!-- src: packages/core/src/write-path/retry-unit.ts:31-41 -->

## Where to go next

- [Write rows, events and reactions](write-rows-events-and-reactions.md): what the unit writes after the decision.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the receipt this unit holds.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
