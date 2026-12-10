# Decide whether a change concerns a principal

<!-- page: template=flow-page/1 head=a1eff492 -->

For a pokes view, a batch of changes to one entity concerns a principal when a changed row is in the principal's plan after the batch or was before it.

<!-- src: packages/core/src/invoker/pokes-concern-of.ts:15-24 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Build the pokes view of a session](build-the-pokes-view-of-a-session.md).

## Diagram

```mermaid
flowchart TD
  START(["A batch changes rows of a watched entity"])
  S1{"Plan field hidden, sealed or unknown?"}
  S2{"A changed row has no image?"}
  S3{"Changed row in plan after batch?"}
  S4{"Earlier image cannot be told?"}
  S5{"Changed row in plan before batch?"}
  E1(["E1: done"])
  E2(["E2: done"])
  E3(["E3: done"])
  E4(["E4: done"])
  E5(["E5: nothing to do"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E4
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `done` | The plan's condition names a field that is hidden, sealed or not in the entity. | No HTTP answer. The test returns true: the change is named in the poke. | [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "what cannot be decided in memory concerns the principal" |
| E2 | `done` | A changed row is in the plan's selection after the batch. | No HTTP answer. The test returns true. | [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "a row of the plan after the batch concerns it" |
| E3 | `done` | A changed row was in the plan's selection before the batch and left it. | No HTTP answer. The test returns true. | [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "a row that left the plan in the batch concerns it" |
| E4 | `done` | A row is purged or not loaded, the filter cannot judge it, or its earlier image cannot be rebuilt. | No HTTP answer. The test returns true, because what it cannot decide counts as concerned. | [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "an event of another shape concerns it: a rename is recorded in the shape, not the schema version"; [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "an event of an older schema version concerns it: its before-image has the old names" |
| E5 | `nothing to do` | No changed row is in the plan before or after the batch. | No HTTP answer. The test returns false and no poke names the entity. | [pokes-concern-of.test.ts](../../packages/core/src/invoker/pokes-concern-of.test.ts): "another's row, changed or created, concerns nobody here" |

<!-- src: packages/core/src/invoker/pokes-concern-of.ts:30-34, packages/core/src/invoker/pokes-concern-of.ts:69-74, packages/core/src/invoker/pokes-concern-of.ts:35-41, packages/core/src/invoker/pokes-concern-of.ts:43-68, packages/core/src/invoker/pokes-concern-of.test.ts:80, packages/core/src/invoker/pokes-concern-of.test.ts:40, packages/core/src/invoker/pokes-concern-of.test.ts:50, packages/core/src/invoker/pokes-concern-of.test.ts:96, packages/core/src/invoker/pokes-concern-of.test.ts:102, packages/core/src/invoker/pokes-concern-of.test.ts:44 -->

## Steps

- **S1** The top-level field names of the plan's condition are read. A field that is hidden, sealed or not declared makes the whole test opaque.
- **S2** A change carries the row's post-image and its events. A purged row or one not loaded has no image.
- **S3** The row is matched against the plan in memory and no row is loaded. A filter that throws counts as a match.
- **S4** The earlier image is the post-image with the before-images of the batch's events put back, for the named fields. A row created in the batch has none. An earlier image cannot be told when an event has another shape or schema version than the current one, a value changes type, or a value is an object.
- **S5** The earlier image is matched against the plan, so a row that left the view still concerns the principal.

<!-- src: packages/core/src/invoker/pokes-concern-of.ts:30-34, packages/core/src/invoker/pokes-concern-of.ts:9-13, packages/core/src/invoker/pokes-concern-of.ts:35-41, packages/core/src/invoker/pokes-concern-of.ts:43-68, packages/core/src/invoker/pokes-concern-of.ts:71-73 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/pokes-concern-of.ts:25-75 -->

## Where to go next

- [Build the pokes view of a session](build-the-pokes-view-of-a-session.md): the view that holds this test.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
