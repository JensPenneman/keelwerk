# Change a role

<!-- page: template=flow-page/1 head=a1eff492 -->

An admin or the owner changes the role of a member to admin, member or viewer, never to owner.

<!-- src: packages/module-members/src/actions/membership/change-role.ts:7-27, packages/module-members/src/policies/membership/admins-change-roles.ts:6-12 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.membership.changeRole"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rule adminsChangeRoles allows the caller?"}
  S5[["Load the target and decide"]]
  S6{"Target is visible to the caller?"}
  S7{"Caller holds admin or owner now?"}
  S8{"Role differs from the current one?"}
  S9["Set the role"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: ok 200"])
  E7(["E7: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 --> E7
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S5 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E6,E7 ok
  class E2,E3,E4,E5 err
  class S1,S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result            | When                                                                                                                                     | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                         |
| --- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.                                                               | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                              |
| E2  | `core.validation` | `role` is not `admin`, `member` or `viewer` (`owner` cannot be named), or `id` is missing or not text, or `ifVersion` is not an integer. | 422.                                                                                                                              | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"                                                                                                                                                            |
| E3  | `core.forbidden`  | The session shows no admin or owner role.                                                                                                | 403.                                                                                                                              | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"                                                                                                                                                            |
| E4  | `core.not_found`  | The target is the owner's membership, or no membership has the id.                                                                       | 404: `members.membership <id> does not exist`.                                                                                    | [live-admin.test.ts](../../test/live-admin.test.ts): "on the owner row, changeRole and removeMember answer not_found, and no one gets owner by a role change"                                                                                                                                                                     |
| E5  | `core.forbidden`  | The caller's live membership is not admin or owner any more, though the session says so.                                                 | 403: "Admins and the owner change the role of a member, but never to owner."                                                      | [live-admin.test.ts](../../test/live-admin.test.ts): "a demoted admin cannot grant roles or remove members, a live admin can"                                                                                                                                                                                                     |
| E6  | `ok`              | The requested role is the current role.                                                                                                  | 200; nothing is written.                                                                                                          | none                                                                                                                                                                                                                                                                                                                              |
| E7  | `ok`              | The requested role differs from the current role.                                                                                        | 200; the membership holds the new role.                                                                                           | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"; [inviter-removed.test.ts](../../test/inviter-removed.test.ts): "demoting an admin withdraws their pending invitations; promoting to admin withdraws none" |

<!-- src: packages/core/src/registry/action-entry-of.ts:58-72, packages/module-members/src/actions/membership/change-role.ts:15-27, packages/module-members/src/policies/membership/admins-change-roles.ts:6-12, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/test/roles.test.ts:74, packages/module-members/test/live-admin.test.ts:44, packages/module-members/test/live-admin.test.ts:82, packages/module-members/test/inviter-removed.test.ts:53 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `role` is one of `admin`, `member`, `viewer`; `id` is text and names the target; `ifVersion` is absent or an integer.
- **S4** The rule `members.membership.adminsChangeRoles` allows a person whose session shows an `admin` or `owner` membership.
- **S5** The target row loads under the rules of the caller.
- **S6** The deny rule `members.membership.ownerKept` hides the owner row, so a call on it answers not found and the reason is never shown.
- **S7** The caller's membership is loaded, not read from the session, so a demoted admin with an open session grants no role.
- **S8** Setting the role a member already holds changes nothing.
- **S9** The role is set. A change to `member` or `viewer` also withdraws the pending invitations the member issued; a change to `admin` withdraws none.

<!-- src: packages/core/src/registry/action-entry-of.ts:58-72, packages/module-members/src/actions/membership/change-role.ts:15-27, packages/module-members/src/policies/membership/admins-change-roles.ts:6-12, packages/module-members/src/policies/membership/owner-kept.ts:5-16, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/src/lib/withdraw-invitations-of.ts:12-20, packages/core/src/write-path/load-target.ts:53-70 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/actions/membership/change-role.ts:14-18 -->

## Where to go next

- [Settle an ended invitation](settle-an-ended-invitation.md): each withdrawn invitation settles in the same unit.
- [Transfer ownership](transfer-ownership.md): the only way to give the owner role.
- [Enrich a principal with its role](enrich-a-principal-with-its-role.md): the next revalidation reads the new role.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
