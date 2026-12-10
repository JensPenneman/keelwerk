# Withdraw an invitation

<!-- page: template=flow-page/1 head=a1eff492 -->


The inviter, an admin or the owner moves a pending invitation to `withdrawn` with the generated update; its token stops working.

<!-- src: packages/module-members/src/policies/invitation/withdraw.ts:6-25, packages/module-members/src/policies/invitation/admins-withdraw.ts:6-28 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.invitation.update"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3[["Load the target and decide"]]
  S4{"Invitation is pending and in reach?"}
  S5{"Change sets status to withdrawn only?"}
  S6["Set status to withdrawn"]
  E1(["E1: shared"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> E4
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S3 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E4 ok
  class E2,E3 err
  class S1,S3 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result           | When                                                                        | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ---------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.  | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                                                                                  |
| E2  | `core.not_found` | The invitation is not pending, or is out of the caller's reach.             | 404: `members.invitation <id> does not exist`.                                                                                    | [invitations.test.ts](../../test/invitations.test.ts): "the inviter and the admins and owner withdraw a pending invitation, no one else, and a withdrawn one cannot be accepted"; [ended-invitations.test.ts](../../test/ended-invitations.test.ts): "in a tenant whose owner was erased, an admin cannot withdraw the owner invitation of the operator, and its token still accepts" |
| E3  | `core.forbidden` | The change sets `status` to anything but `withdrawn`.                       | 403.                                                                                                                              | [invitations.test.ts](../../test/invitations.test.ts): "the withdraw rule moves a pending invitation to withdrawn and to nothing else"                                                                                                                                                                                                                                                |
| E4  | `ok`             | The caller reaches the pending invitation and sets `status` to `withdrawn`. | 200; the invitation reads `withdrawn`.                                                                                            | [ended-invitations.test.ts](../../test/ended-invitations.test.ts): "the owner and another admin withdraw an invitation an admin issued"                                                                                                                                                                                                                                               |

<!-- src: packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/src/policies/invitation/admins-withdraw.ts:13-28, packages/module-members/test/invitations.test.ts:38, packages/module-members/test/ended-invitations.test.ts:119, packages/module-members/test/invitations.test.ts:57, packages/module-members/test/ended-invitations.test.ts:98, packages/core/src/write-path/load-target.ts:53-70 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The call is the generated `update` of an invitation: `id`, `ifVersion` and a `patch`. Two rules allow it, each only to `withdrawn` and only on `status`.
- **S4** `members.invitation.withdraw` reaches the pending invitations the caller issued, while the caller holds a membership. `members.invitation.adminsWithdraw` reaches the pending invitations of the tenant for an admin or the owner, except an owner invitation. Other rows are not found.
- **S5** The rule `check` requires the stored status to be `withdrawn` after the change.
- **S6** The status is set to `withdrawn`; the reaction that settles it runs in the same unit.

<!-- src: packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/src/policies/invitation/admins-withdraw.ts:13-28, packages/core/src/authorization/forbidden-changes.ts:18-35 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/policies/invitation/withdraw.ts:11-25 -->

## Where to go next

- [Settle an ended invitation](settle-an-ended-invitation.md): the withdrawn invitation loses its address.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
