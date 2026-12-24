# Check written rows against the item rules

<!-- page: template=flow-page/1 head=a1eff492 -->

After a command writes its rows, the item rules judge each row it wrote of its own entity by what happened to it, created or changed; a refusal fails the unit and rolls the writes back.

<!-- src: packages/core/src/write-path/check-written-items.ts:67-130 -->

Reached from: [Check and stage written items](check-and-stage-written-items.md), [Write rows, events and reactions](write-rows-events-and-reactions.md).

An item rule is a rule over one row of an entity. A post-image is the row as the command leaves it; a pre-image is the row as it was loaded.

## Diagram

```mermaid
flowchart TD
  START(["The unit has written the rows"])
  S1{"Action is mounted on an entity?"}
  S2{"Rows of that entity were written?"}
  S3["Compile the rule plan of each row"]
  S4["Judge a created row as a create, a changed row as a change"]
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
  S4 --> S5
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
| E1 | `core.forbidden` | The item rules refuse a row the command wrote of its own entity, or a field that row sets. | 403 with the deny rule's reason, else `The caller is not allowed to do "<action>".` | [check-written-items.test.ts](../../packages/core/src/write-path/check-written-items.test.ts): "a deny bound to Y still refuses the write over Y"; [check-written-items-rows.test.ts](../../packages/core/src/write-path/check-written-items-rows.test.ts): "one refused row of several refuses the call"; [check-written-items-fields.test.ts](../../packages/core/src/write-path/check-written-items-fields.test.ts): "a field deny refuses a create that sets the field"; [run-command-drafts.test.ts](../../packages/testing/test/kernel/run-command-drafts.test.ts): "an item check that fails rolls the unit back with forbidden" |
| E2 | `continues` | The action has no entity, no own row was written, or every row is allowed. | No answer is sent. The unit goes on to its effects and its commit. | [check-written-items.test.ts](../../packages/core/src/write-path/check-written-items.test.ts): "a write over Y is not refused by a deny bound to X"; [check-written-items-rows.test.ts](../../packages/core/src/write-path/check-written-items-rows.test.ts): "a row of another entity is written under the module authority and is not judged" |

<!-- src: packages/core/src/write-path/check-written-items.ts:77-130, packages/core/src/authorization/forbidden-error.ts:15-24, packages/core/src/write-path/check-written-items.test.ts:51, packages/core/src/write-path/check-written-items.test.ts:55, packages/testing/test/kernel/run-command-drafts.test.ts:17, packages/core/src/write-path/check-written-items-rows.test.ts:115, packages/core/src/write-path/check-written-items-rows.test.ts:127, packages/core/src/write-path/check-written-items-fields.test.ts:66 -->

## Steps

- **S1** A command not mounted on an entity has no row conditions to check. Rows of other entities were written under their module's own authority.
- **S2** Every row the command wrote of its own entity is checked, whatever the command: a generated action, `set` or a custom command, the new rows of an instance command included.
- **S3** `compilePlan` builds the allow, deny and field-deny clauses for the action, the entity, the principal, the transport and the input the call ran under. An item of a generated `set` takes the rules of the operation it was written by and is judged under its own input.
- **S4** Each row is judged by what happened to it, whatever the command's own operation: a row without a pre-image was created and meets the plan of a create; a row with one was changed and meets the plan of a change. A `config.set` notice row is always a changed row. A row an instance command creates passes an allow of its own, because the allow that selected the target does not carry over to it: a second allow over the command whose `where` admits the new row lets it pass, and also widens which targets the caller may pick.
- **S5** The check runs after the state is written, so a rule over a relation sees the new rows. A condition compares by the kind of its field: a decimal by its value, so `200.0` meets `lte '200.00'` and `1000.00` does not. A changed row has its pre-image and sets the fields that differ from it. A created row sets the fields that differ from the entity's start row: each declared field at its declared default, else null. The fields a row sets lie within the field lists of the allows that passed and outside every field deny that matches the row.
- **S6** One refused row refuses the call: `forbidden` fails the unit, so the rows and events roll back.

<!-- src: packages/core/src/write-path/check-written-items.ts:67-130, packages/core/src/write-path/check-written-items.ts:26-34, packages/core/src/dsl/config-start-row.ts:3-11, packages/core/src/write-path/check-written-items.ts:96-101, packages/core/src/write-path/check-written-items.ts:116-121, packages/core/src/authorization/field-comparison.ts:14-33 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/write-path/check-written-items.ts:67-130 -->

## Where to go next

- [Check and stage written items](check-and-stage-written-items.md): the staging before the write.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): the unit that holds the check.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
