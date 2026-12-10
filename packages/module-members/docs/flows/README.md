# Members module flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/module-members](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Accept an invitation"]]
  F2[["Check an invitation token"]]
  F3[["Invite a person"]]
  F4[["Invite the first owner"]]
  F5[["Change a role"]]
  F6[["Remove a member"]]
  F7[["Transfer ownership"]]
  F8[["Withdraw an invitation"]]
  F9[["Expire an invitation"]]
  F10[["Settle an ended invitation"]]
  F11[["Enrich a principal with its role"]]
  F12[["Find invitations of an erased person"]]
  F13[["Update or archive a membership"]]
  X1[["Life of an action call"]]
  X2[["Load the target and decide"]]
  X1 --> F1
  F1 --> X1
  X1 --> F3
  F3 --> X1
  X1 --> F4
  F4 --> X1
  X1 --> F5
  F5 --> X1
  X1 --> F6
  F6 --> X1
  X1 --> F7
  F7 --> X1
  X1 --> F8
  F8 --> X1
  X1 --> F9
  F9 --> X1
  X1 --> F13
  F13 --> X1
  F5 --> X2
  F6 --> X2
  F7 --> X2
  F8 --> X2
  F1 --> F2
  F2 --> F1
  F1 --> F10
  F3 --> F9
  F3 --> F10
  F3 --> F1
  F3 --> F8
  F4 --> F1
  F4 --> F10
  F4 --> F9
  F5 --> F10
  F5 --> F7
  F6 --> F10
  F7 --> F5
  F7 --> F6
  F8 --> F10
  F9 --> F10
  F10 --> F1
  click F1 href "accept-an-invitation.md"
  click F2 href "check-an-invitation-token.md"
  click F3 href "invite-a-person.md"
  click F4 href "invite-the-first-owner.md"
  click F5 href "change-a-role.md"
  click F6 href "remove-a-member.md"
  click F7 href "transfer-ownership.md"
  click F8 href "withdraw-an-invitation.md"
  click F9 href "expire-an-invitation.md"
  click F10 href "settle-an-ended-invitation.md"
  click F11 href "enrich-a-principal-with-its-role.md"
  click F12 href "find-invitations-of-an-erased-person.md"
  click F13 href "update-or-archive-a-membership.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X2 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13 link
  class X1,X2 outside
```

Links in the map: [Accept an invitation](accept-an-invitation.md), [Check an invitation token](check-an-invitation-token.md), [Invite a person](invite-a-person.md), [Invite the first owner](invite-the-first-owner.md), [Change a role](change-a-role.md), [Remove a member](remove-a-member.md), [Transfer ownership](transfer-ownership.md), [Withdraw an invitation](withdraw-an-invitation.md), [Expire an invitation](expire-an-invitation.md), [Settle an ended invitation](settle-an-ended-invitation.md), [Enrich a principal with its role](enrich-a-principal-with-its-role.md), [Find invitations of an erased person](find-invitations-of-an-erased-person.md), [Update or archive a membership](update-or-archive-a-membership.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/write-path/load-target.ts:53-70, packages/module-members/src/lib/issue-invitation.ts:43-50, packages/module-members/src/reactions/settle-ended-invitation.ts:14-17 -->

## Flows

| Flow                                                                            | Starts when                                         | Endings                     |
| ------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------- |
| [Accept an invitation](accept-an-invitation.md)                                 | A person calls members.invitation.accept            | 7: 1 ok, 4 refused, 2 other |
| [Check an invitation token](check-an-invitation-token.md)                       | Accept checks the token                             | 4: 3 refused, 1 other       |
| [Invite a person](invite-a-person.md)                                           | A person calls members.invitation.invite            | 7: 2 ok, 4 refused, 1 other |
| [Invite the first owner](invite-the-first-owner.md)                             | An operator calls members.invitation.createOwner    | 6: 2 ok, 3 refused, 1 other |
| [Change a role](change-a-role.md)                                               | A person calls members.membership.changeRole        | 7: 2 ok, 4 refused, 1 other |
| [Remove a member](remove-a-member.md)                                           | A person calls members.membership.removeMember      | 6: 1 ok, 4 refused, 1 other |
| [Transfer ownership](transfer-ownership.md)                                     | A person calls members.membership.transferOwnership | 7: 1 ok, 5 refused, 1 other |
| [Withdraw an invitation](withdraw-an-invitation.md)                             | A person calls members.invitation.update            | 4: 1 ok, 2 refused, 1 other |
| [Expire an invitation](expire-an-invitation.md)                                 | A timer runs members.expireInvitation               | 5: 2 ok, 1 refused, 2 other |
| [Settle an ended invitation](settle-an-ended-invitation.md)                     | An invitation event is committed                    | 4: 4 other                  |
| [Enrich a principal with its role](enrich-a-principal-with-its-role.md)         | A session opens or revalidates                      | 3: 3 other                  |
| [Find invitations of an erased person](find-invitations-of-an-erased-person.md) | The erasure step asks members.invitations           | 2: 2 other                  |
| [Update or archive a membership](update-or-archive-a-membership.md)             | A caller calls members.membership.update            | 2: 1 refused, 1 other       |

<!-- src: packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/invite.ts:16-23, packages/module-members/src/actions/invitation/create-owner.ts:17-22, packages/module-members/src/actions/membership/change-role.ts:14-18, packages/module-members/src/actions/membership/remove-member.ts:13-16, packages/module-members/src/actions/membership/transfer-ownership.ts:10-13, packages/module-members/src/actions/expire-invitation.ts:13-17, packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/src/reactions/settle-ended-invitation.ts:14-17 -->

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md), Core

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/write-path/load-target.ts:53-70 -->
