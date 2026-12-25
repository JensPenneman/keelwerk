# Read rows with a generated action

<!-- page: template=flow-page/1 head=a1eff492 -->

A generated read opens a read-only unit of the scope, reads the head position first and runs the read of its kind, so the rows and their `state` come from one snapshot.

<!-- src: packages/core/src/generated-actions/run-generated-read.ts:40-94, packages/core/src/generated-actions/register-generated-actions.ts:14-39 -->

Reached from: [Run and answer an action call](run-and-answer-an-action-call.md), [Life of an action call](life-of-an-action-call.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

A generated action is one keelwerk adds to every entity. Its reads are `get`, `query`, `changes`, `queryChanges` and `history`; the invoker runs them here and calls no handler.

## Diagram

```mermaid
flowchart TD
  START(["A generated read is invoked"])
  S1{"Kind has a read and the entity exists?"}
  S2["Take the rules and the token key"]
  S3["Open a read-only unit of the scope"]
  S4{"Unit is in a namespace scope?"}
  S5["Read the head position"]
  S6["Run the read of the action's kind"]
  E1(["E1: core.not_implemented 501"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 --> S6
  S6 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_implemented` | The action's generated kind has no read, or the entity is not in the registry. | 501: the action "is not served by this release." | `packages/core/src/generated-actions/run-generated-read.ts:50-55` |
| E2 | `core.internal` | The unit's scope is a namespace scope. | 500: "a read ran in a namespace scope". | `packages/core/src/generated-actions/run-generated-read.ts:66-67` |
| E3 | `continues` | The read answers its rows. | No answer is sent here; the output goes on to [Shape and send the answer](shape-and-send-the-answer.md). | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "create, get, update, archive, restore and query" |

<!-- src: packages/core/src/generated-actions/run-generated-read.ts:45-56, packages/core/src/generated-actions/run-generated-read.ts:66-67, packages/core/src/generated-actions/run-generated-read.ts:68-90, packages/testing/test/kernel/generated-actions.test.ts:29, packages/core/src/generated-actions/run-generated-read.ts:69 -->

## Steps

- **S1** The kind is looked up in the table of reads. The entity comes from the action's `entity`.
- **S2** The rules are the given ones, else the app's effective rules. The transport defaults to `null`. The sealing key of the scope's state tokens is derived once, between two checks of the abort signal.
- **S3** The unit is read-only, so a generated read writes nothing, and it takes the abort signal of the call.
- **S4** A read always runs in a tenant, backend or deployment scope.
- **S5** The head is the unit's first statement, `0` for a scope that never appended. The `state` a read returns describes the snapshot its rows come from.
- **S6** The read gets the unit, entity, action, principal, rules, transport, input and head, and the data its state tokens need: epoch, flags and sealing key. It reads under the caller's read plan and shows no hidden, sealed, verifier or secret field.

<!-- src: packages/core/src/generated-actions/run-generated-read.ts:45-93, packages/core/src/generated-actions/generated-read-input.ts:11-28, packages/core/src/generated-actions/read-session.ts:26-63, packages/core/src/generated-actions/register-generated-actions.ts:24-43 -->

The reads have their own pages:

- `get`: [Read rows by id with a generated get](read-rows-by-id-with-a-generated-get.md).
- `query`: [Read a page with a generated query](read-a-page-with-a-generated-query.md).
- `changes`: [Read the changes of an entity](read-the-changes-of-an-entity.md).
- `queryChanges`: [Read the changes of a query](read-the-changes-of-a-query.md).
- `history`: [Read the history of a row](read-the-history-of-a-row.md).
- `config.get`: [Read the configuration of a tenant](read-the-configuration-of-a-tenant.md).

## Settings and limits

- `timeoutMs`: the action's own deadline; the invoker aborts the read's signal when it passes.
- `epoch`: the scope's epoch, `0` by default; a state token of another epoch resets.

<!-- src: packages/core/src/invoker/stages/execute.ts:110-136, packages/core/src/generated-actions/run-generated-read.ts:28-32, packages/testing/test/kernel/generated-actions.test.ts:278 -->

## Where to go next

- [Read rows by id with a generated get](read-rows-by-id-with-a-generated-get.md): `get`, now or as of an instant.
- [Read a page with a generated query](read-a-page-with-a-generated-query.md): `query`, a filtered and sorted page.
- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how a handler's requests are answered for other queries.
- [Shape and send the answer](shape-and-send-the-answer.md): the rows become the answer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
