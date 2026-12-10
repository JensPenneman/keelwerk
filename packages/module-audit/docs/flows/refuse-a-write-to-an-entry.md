# Refuse a write to an entry

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller who tries to create, update, archive or restore an audit entry gets `core.not_implemented`, because the entity mounts none of those actions.

<!-- src: packages/module-audit/src/entities/entry.ts:59, packages/core/src/registry/generated-actions-of.ts:20-26, packages/core/src/registry/generated-actions-of.ts:54-61, packages/core/src/invoker/stages/locate.ts:26 -->

Reached from: [Audit module flows](README.md), [@keelwerk/module-audit](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls audit.entry.create"])
  S1[["Life of an action call"]]
  S2{"Common steps reach the lookup?"}
  S3["Look up the action in the registry"]
  E1(["E1: shared"])
  E2(["E2: core.not_implemented 501"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                            |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call before the lookup.                     | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                 |
| E2  | `core.not_implemented` | The call names `audit.entry.create`, `audit.entry.update`, `audit.entry.archive` or `audit.entry.restore`. | 501: "\"audit.entry.create\" is not an action of this app." with the reference called.                                            | [integrity.test.ts](../../test/integrity.test.ts): "create, update, archive and restore are refused to an operator and a tenant admin; reads answer" |

<!-- src: packages/core/src/invoker/stages/locate.ts:23-26, packages/core/src/invoker/stages/unknown-action.ts:4-9, packages/core/src/invoker/create-invoker.ts:90-95, packages/module-audit/test/integrity.test.ts:77-117 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** A refusal by a common step ends the call there.
- **S3** The entity `audit.entry` sets `generated: { set: false, create: false }`. Switching off `set` removes `create`, `update`, `archive` and `restore` together, so the registry holds none of the four. The test proves that the call is refused; the code gives the code `core.not_implemented`.
- The rule `audit.entry.noWrites` denies every write of `audit.entry` to every principal kind. It is never reached today, because no write action exists; it keeps the entry closed if one is mounted. A policy override cannot allow past it.
- The module's own reaction writes entries through its mounted action, which checks no entity rule. See [Record an event](record-an-event.md).

<!-- src: packages/module-audit/src/entities/entry.ts:59, packages/core/src/registry/generated-actions-of.ts:54-61, packages/module-audit/src/policies/entry/no-writes.ts:5-11, packages/module-audit/src/entities/entry.ts:18-23, packages/module-audit/test/integrity.test.ts:17-61 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-audit/src/base.ts:4-9 -->

## Where to go next

- [Record an event](record-an-event.md): the only way an entry is written.
- [Read audit entries](read-audit-entries.md): who reads entries.
- [Audit module flows](README.md): every flow of this package.
- [@keelwerk/module-audit](../../README.md): what the package adds and how to use it.
