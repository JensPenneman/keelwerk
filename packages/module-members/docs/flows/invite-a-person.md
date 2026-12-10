# Invite a person

<!-- page: template=flow-page/1 head=a1eff492 -->


An admin or the owner invites an address to hold a role; the accept token appears once, unless a delivery filler takes it.

<!-- src: packages/module-members/src/actions/invitation/invite.ts:16-50, packages/module-members/src/lib/issue-invitation.ts:32-80 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.invitation.invite"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rule adminsInvite allows the caller?"}
  S5{"Caller holds admin or owner now?"}
  S6{"Address has a live pending invitation?"}
  S7["Issue the invitation"]
  S8{"A delivery filler takes the token?"}
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: core.conflict 409"])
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
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 --> S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E6,E7 ok
  class E2,E3,E4,E5 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                                     | The caller receives                                                                                                               | Proved by                                                                                                                                                                        |
| --- | ----------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.               | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                             |
| E2  | `core.validation` | `email` is not an address, or `role` is not `admin`, `member` or `viewer`.               | 422 with one issue per field.                                                                                                     | none                                                                                                                                                                             |
| E3  | `core.forbidden`  | The session shows no admin or owner role, or the caller is not a person.                 | 403.                                                                                                                              | [invitations.test.ts](../../test/invitations.test.ts): "a member or viewer cannot invite"                                                                                        |
| E4  | `core.forbidden`  | The caller's live membership is not admin or owner any more, though the session says so. | 403: "Admins and the owner invite people."                                                                                        | [live-admin.test.ts](../../test/live-admin.test.ts): "a removed admin whose session is still open issues no invitation and no token"                                             |
| E5  | `core.conflict`   | The address has a pending invitation that has not expired.                               | 409: "This address has a pending invitation; withdraw it first."                                                                  | [invitations.test.ts](../../test/invitations.test.ts): "a second pending invitation for one address is refused without naming it, and after expiry the address is invited again" |
| E6  | `ok`              | No delivery filler takes the token.                                                      | 200 with `id`, `token` and `expiresAt`; the token appears in this answer only.                                                    | [alone.test.ts](../../test/alone.test.ts): "the owner invites a user, who accepts with the token, gains the member role and is admitted by a rule using hasRole"                 |
| E7  | `ok`              | A delivery filler takes the token.                                                       | 200 with `id` and `expiresAt`; no `token`.                                                                                        | [delivery.test.ts](../../test/delivery.test.ts): "with a delivery filler invite answers no token, the filler receives it once, and that token is accepted"                       |

<!-- src: packages/module-members/src/actions/invitation/invite.ts:18-50, packages/module-members/src/policies/invitation/admins-invite.ts:6-12, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/src/lib/issue-invitation.ts:78, packages/module-members/test/invitations.test.ts:170, packages/module-members/test/live-admin.test.ts:24, packages/module-members/test/invitations.test.ts:131, packages/module-members/test/alone.test.ts:48, packages/module-members/test/delivery.test.ts:7 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `email` is an address, normalised and sealed; `role` is one of `admin`, `member`, `viewer`. The owner role cannot be named.
- **S4** The rule `members.invitation.adminsInvite` allows a person whose session shows an `admin` or `owner` membership.
- **S5** The caller's membership is loaded, not read from the session, so a removed or demoted admin with an open session issues no invitation. This runs before any address is read.
- **S6** The pending invitation of the address is looked up by the keyed digest of the address. One that has expired is set to `expired` and replaced.
- **S7** A new `pending` invitation is written with `invitedBy` set to the caller, a verifier of the token and an expiry; the keyed timer `expire:<id>` is set for the expiry.
- **S8** Each delivery filler gets `email`, `token`, `role` and `expiresAt` and returns effects that join the decision. The token is in the answer only when no filler exists.

<!-- src: packages/module-members/src/actions/invitation/invite.ts:16-50, packages/module-members/src/policies/invitation/admins-invite.ts:6-12, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/src/lib/issue-invitation.ts:32-80, packages/module-members/src/extension-points/invitation-delivery.ts:5-24 -->

## Settings and limits

- An invitation can be accepted for 7 days; the expiry timer is keyed `expire:<invitation id>`.
- The accept token has the shape `kwi_<public id>_<secret>`.

<!-- src: packages/module-members/src/lib/invitation-lifetime-days.ts:2, packages/module-members/src/lib/issue-invitation.ts:42-49, packages/module-members/src/lib/invitation-token-prefix.ts:1-2 -->

## Where to go next

- [Expire an invitation](expire-an-invitation.md): the timer set in S7 settles an unused invitation.
- [Settle an ended invitation](settle-an-ended-invitation.md): an expired pending invitation of the address is retired and settled.
- [Accept an invitation](accept-an-invitation.md): the invited person presents the token.
- [Withdraw an invitation](withdraw-an-invitation.md): the inviter or an admin ends it early.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
