# Accept an invitation

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person presents an invitation token and becomes a member of the tenant with the invited role.

<!-- src: packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/accept.ts:58-75 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.invitation.accept"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input holds a token?"}
  S4{"Rule invitees allows the caller?"}
  S5[["Check an invitation token"]]
  S6{"Token check passes?"}
  S7{"Caller is a member already?"}
  S8["Write membership and accepted invitation"]
  S9{"Store accepts the writes?"}
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: passed through 404"])
  E5(["E5: core.conflict 409"])
  E6(["E6: core.conflict 409"])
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
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 --> S9
  S9 -->|"no"| E6
  S9 -->|"yes"| E7
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S5 href "check-an-invitation-token.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E7 ok
  class E2,E3,E4,E5,E6 err
  class S1,S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Check an invitation token](check-an-invitation-token.md).

## Endings

| End | Result            | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                 |
| --- | ----------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                      |
| E2  | `core.validation` | `token` is missing or is not a string.                                     | 422 with an issue on `token`.                                                                                                     | none                                                                                                                                                                                                                                                                                                      |
| E3  | `core.forbidden`  | The caller is not a person: an operator or a service.                      | 403.                                                                                                                              | none                                                                                                                                                                                                                                                                                                      |
| E4  | `passed through`  | The token check refuses the call.                                          | 404 with `members.invitation_invalid`: "This invitation is invalid, expired, withdrawn or already used."                          | [invitations.test.ts](../../test/invitations.test.ts): "a second accept of one invitation is refused, by the same person and by another"; [invitations.test.ts](../../test/invitations.test.ts): "an invitation past its expiry is refused before its timer has run, and its address is invited again"    |
| E5  | `core.conflict`   | The caller already holds a membership in the tenant.                       | 409: "You are already a member of this tenant."                                                                                   | [invitations.test.ts](../../test/invitations.test.ts): "accept refuses a person who is a member already"                                                                                                                                                                                                  |
| E6  | `core.conflict`   | An owner invitation is accepted in a tenant that already has an owner.     | 409; no second owner row is written.                                                                                              | [owner-index.test.ts](../../test/owner-index.test.ts): "an invitation turned into an owner one in a tenant that has an owner is refused as a conflict, and no second owner exists"                                                                                                                        |
| E7  | `ok`              | Every check passes.                                                        | 200 with `membershipId` and `role`.                                                                                               | [alone.test.ts](../../test/alone.test.ts): "the owner invites a user, who accepts with the token, gains the member role and is admitted by a rule using hasRole"; [erasure.test.ts](../../test/erasure.test.ts): "accepting ends the invitation: its key is shredded, the address stays under the person" |

<!-- src: packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/accept.ts:54-57, packages/module-members/src/errors/invitation-invalid.ts:3-6, packages/module-members/src/entities/membership.ts:16-18, packages/module-members/src/policies/invitation/invitees.ts:6-11, packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-members/test/invitations.test.ts:95, packages/module-members/test/invitations.test.ts:84, packages/module-members/test/invitations.test.ts:150, packages/module-members/test/owner-index.test.ts:59, packages/module-members/test/alone.test.ts:48, packages/module-members/test/erasure.test.ts:47 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `token` is a secret string. The secret is never stored or echoed.
- **S4** The rule `members.invitation.invitees` allows a person. An anonymous caller gets 401 "Sign in to do this."
- **S5** The token check reads the token and the invitation behind it; the next page lists its refusals.
- **S6** Any refusal of the token check is handed on unchanged as `members.invitation_invalid`.
- **S7** The membership of the caller is looked up by `subject`; one person holds one membership per tenant.
- **S8** The invitation becomes `accepted` and keeps its address under the caller as data subject; a membership with the invited role and `invitationId` is created.
- **S9** The store keeps one live owner per tenant: a second owner row is refused by its unique index on `role`.

<!-- src: packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-members/src/actions/invitation/accept.ts:21-26, packages/module-members/src/policies/invitation/invitees.ts:6-11, packages/module-members/src/actions/invitation/accept.ts:54-75, packages/module-members/src/entities/membership.ts:7-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/actions/invitation/accept.ts:20-26 -->

## Where to go next

- [Check an invitation token](check-an-invitation-token.md): the token and invitation checks of S5.
- [Settle an ended invitation](settle-an-ended-invitation.md): the accepted invitation settles in the same unit.
- [Enrich a principal with its role](enrich-a-principal-with-its-role.md): the new membership shows at the next session.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
