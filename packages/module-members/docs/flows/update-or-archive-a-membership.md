# Update or archive a membership

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks for the generated update or archive of a membership; no rule allows either, so the call is refused.

<!-- src: packages/module-members/src/module.generated.ts:32-35, packages/core/src/authorization/evaluate-gate.ts:94-113 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls members.membership.update"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3["Look for an allow rule"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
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

| End | Result           | When                                                                              | The caller receives                                                                                                               | Proved by                                                                                                                              |
| --- | ---------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.        | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                   |
| E2  | `core.forbidden` | No rule allows `update` or `archive` on a membership, so every person is refused. | 403: `The caller is not allowed to do "members.membership.update".`, or the same with `archive`.                                  | [live-admin.test.ts](../../test/live-admin.test.ts): "the generated update and archive of a membership are no longer open to any user" |

<!-- src: packages/core/src/authorization/forbidden-error.ts:18-27, packages/core/src/invoker/stages/authorize.ts:42-46, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/module-members/test/live-admin.test.ts:104 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The rules of the module name `update` and `archive` of a membership only in the deny rule `members.membership.ownerKept`. No allow rule names them, so the gate refuses first and the deny rule is never reached.

<!-- src: packages/module-members/src/module.generated.ts:32-35, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/core/src/authorization/evaluate-gate.ts:94-113 -->

The generated `restore` and `set` of a membership meet the same gate: a `set` passes only when some operation it batches has an allow rule, and none has.

<!-- src: packages/core/src/authorization/evaluate-gate.ts:18-32, packages/core/src/authorization/evaluate-gate.ts:43 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/module.generated.ts:32-35 -->

## Where to go next

- [Change a role](change-a-role.md): the way to set the role of a member.
- [Remove a member](remove-a-member.md): the way to archive a member.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
