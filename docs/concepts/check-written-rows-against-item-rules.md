# Check written rows against the item rules

<!-- page: template=flow-page/1 head=a1eff492 -->

After a command writes its rows, the item rules judge each post-image of the command's own entity; a refusal fails the unit and rolls the writes back.

<!-- src: packages/core/src/write-path/check-written-items.ts:63-121 -->

Reached from: [Check and stage written items](check-and-stage-written-items.md), [Write rows, events and reactions](write-rows-events-and-reactions.md).

An item rule is a rule over one row of an entity. A post-image is the row as the command leaves it; a pre-image is the row as it was loaded.

## Diagram

```mermaid
flowchart TD
  START(["The unit has written the rows"])
  S1{"Action is mounted on an entity?"}
  S2{"Rows of that entity were written?"}
  S3["Compile the rule plan of each row"]
  S4{"Row fits the plan's operation?"}
  S5["Match the rule conditions on the images"]
  S6{"Verdict allows the row?"}
  E1(["E1: core.forbidden 403"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E2
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E1
  S6 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The item rules deny a post-image of the command's own entity. | 403 with the deny rule's reason, else `The caller is not allowed to do "<action>".` | [check-written-items.test.ts](../../packages/core/src/write-path/check-written-items.test.ts): "a deny bound to Y still refuses the write over Y"; [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "an item check that fails rolls the unit back with forbidden" |
| E2 | `continues` | The action has no entity, no own row was written, a row has another operation, or every row is allowed. | No answer is sent. The unit goes on to its effects and its commit. | [check-written-items.test.ts](../../packages/core/src/write-path/check-written-items.test.ts): "a write over Y is not refused by a deny bound to X" |

<!-- src: packages/core/src/write-path/check-written-items.ts:71-121, packages/core/src/authorization/forbidden-error.ts:15-24, packages/core/src/write-path/check-written-items.test.ts:51, packages/core/src/write-path/check-written-items.test.ts:55, packages/testing/test/kernel/run-command-drafts.test.ts:17 -->

## Steps

- **S1** A command not mounted on an entity has no row conditions to check. Rows of other entities were written under their module's own authority.
- **S2** Only rows of the command's own entity are checked.
- **S3** `compilePlan` builds the allow, deny and field-deny clauses for the action, the entity, the principal and the transport the call ran under. A generated `set` takes the operation each row was written by.
- **S4** A created row meets the `create` rules, a changed row the `transition` rules; a row of another operation is passed over. A `config.set` notice row is always a changed row.
- **S5** The check runs after the state is written, so a rule over a relation sees the new rows. A changed row has its pre-image and its changed fields.
- **S6** A denial throws `forbidden`, which fails the unit, so the rows and events roll back.

<!-- src: packages/core/src/write-path/check-written-items.ts:63-121, packages/core/src/write-path/check-written-items.ts:26-34, packages/core/src/dsl/config-start-row.ts:3-11 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/write-path/check-written-items.ts:63-121 -->

## Where to go next

- [Check and stage written items](check-and-stage-written-items.md): the staging before the write.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): the unit that holds the check.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
