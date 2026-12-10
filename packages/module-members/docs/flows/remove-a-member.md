# Remove a member

<!-- page: template=flow-page/1 head=a1eff492 -->

An admin or the owner removes a member; the member's pending invitations are withdrawn in the same unit.

<!-- src: packages/module-members/src/actions/membership/remove-member.ts:7-20, packages/module-members/src/policies/membership/admins-remove-members.ts:6-12 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.membership.removeMember"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rule adminsRemoveMembers allows the caller?"}
  S5[["Load the target and decide"]]
  S6{"Target is visible to the caller?"}
  S7{"Caller holds admin or owner now?"}
  S8["Archive the member and withdraw invitations"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: ok 200"])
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
  S8 --> E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S5 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E6 ok
  class E2,E3,E4,E5 err
  class S1,S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result            | When                                                                                     | The caller receives                                                                                                               | Proved by                                                                                                                                                     |
| --- | ----------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.               | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                          |
| E2  | `core.validation` | `id` is missing or is not text, or `ifVersion` is not an integer.                        | 422 with an issue on the member: "The input of "members.membership.removeMember" does not match its schema."                      | none                                                                                                                                                          |
| E3  | `core.forbidden`  | The session shows no admin or owner role.                                                | 403.                                                                                                                              | none                                                                                                                                                          |
| E4  | `core.not_found`  | The target is the owner's membership, or no membership has the id.                       | 404: `members.membership <id> does not exist`.                                                                                    | [live-admin.test.ts](../../test/live-admin.test.ts): "on the owner row, changeRole and removeMember answer not_found, and no one gets owner by a role change" |
| E5  | `core.forbidden`  | The caller's live membership is not admin or owner any more, though the session says so. | 403: "Admins and the owner remove a member."                                                                                      | [live-admin.test.ts](../../test/live-admin.test.ts): "a demoted admin cannot grant roles or remove members, a live admin can"                                 |
| E6  | `ok`              | Every check passes.                                                                      | 200; the membership is archived.                                                                                                  | [inviter-removed.test.ts](../../test/inviter-removed.test.ts): "removing an admin withdraws the invitations they issued, and their token is dead"             |

<!-- src: packages/core/src/registry/action-entry-of.ts:58-72, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-members/src/actions/membership/remove-member.ts:13-20, packages/module-members/src/policies/membership/admins-remove-members.ts:6-12, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/test/live-admin.test.ts:82, packages/module-members/test/live-admin.test.ts:44, packages/module-members/test/inviter-removed.test.ts:27 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `id` is text and names the target; `ifVersion` is absent or an integer.
- **S4** The rule `members.membership.adminsRemoveMembers` allows a person whose session shows an `admin` or `owner` membership.
- **S5** The target row loads under the rules of the caller.
- **S6** The deny rule `members.membership.ownerKept` hides the owner row, so a call on it answers not found.
- **S7** The caller's membership is loaded, not read from the session, so a removed or demoted admin with an open session removes nobody.
- **S8** The membership is archived. The pending invitations the person issued are set to `withdrawn` in the same unit, so their tokens stop working.

<!-- src: packages/core/src/registry/action-entry-of.ts:58-72, packages/module-members/src/actions/membership/remove-member.ts:13-20, packages/module-members/src/policies/membership/admins-remove-members.ts:6-12, packages/module-members/src/policies/membership/owner-kept.ts:5-16, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/src/lib/withdraw-invitations-of.ts:12-20 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/actions/membership/remove-member.ts:13-16 -->

## Where to go next

- [Settle an ended invitation](settle-an-ended-invitation.md): each withdrawn invitation settles in the same unit.
- [Update or archive a membership](update-or-archive-a-membership.md): the generated archive is open to no one.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
