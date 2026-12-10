# Invite the first owner

<!-- page: template=flow-page/1 head=a1eff492 -->


An operator brings a tenant up by inviting its owner; a repeat withdraws the earlier owner invitation, so one stays live.

<!-- src: packages/module-members/src/actions/invitation/create-owner.ts:7-47, packages/module-members/src/policies/invitation/bring-up.ts:5-10 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls members.invitation.createOwner"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rule bringUp allows the caller?"}
  S5{"Tenant has an owner already?"}
  S6["Withdraw earlier owner invitations"]
  S7["Issue the owner invitation"]
  S8{"A delivery filler takes the token?"}
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.conflict 409"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 --> S7
  S7 --> S8
  S8 -->|"no"| E5
  S8 -->|"yes"| E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5,E6 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                  |
| --- | ----------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                       |
| E2  | `core.validation` | `email` is not an address.                                                 | 422 with an issue on `email`.                                                                                                     | none                                                                                                                                                                       |
| E3  | `core.forbidden`  | The caller is not an operator.                                             | 403.                                                                                                                              | [invitations.test.ts](../../test/invitations.test.ts): "createOwner is operator-only, refuses a tenant with an owner, and a repeat withdraws the earlier owner invitation" |
| E4  | `core.conflict`   | The tenant already has an owner membership.                                | 409: "This tenant already has an owner."                                                                                          | [invitations.test.ts](../../test/invitations.test.ts): "createOwner is operator-only, refuses a tenant with an owner, and a repeat withdraws the earlier owner invitation" |
| E5  | `ok`              | No delivery filler takes the token.                                        | 200 with `id`, `token` and `expiresAt`; the token appears in this answer only.                                                    | [alone.test.ts](../../test/alone.test.ts): "bring-up: the operator invites the owner, who accepts and holds the owner role"                                                |
| E6  | `ok`              | A delivery filler takes the token.                                         | 200 with `id` and `expiresAt`; no `token`.                                                                                        | none                                                                                                                                                                       |

<!-- src: packages/module-members/src/actions/invitation/create-owner.ts:17-47, packages/module-members/src/policies/invitation/bring-up.ts:5-10, packages/module-members/src/lib/issue-invitation.ts:78, packages/module-members/test/invitations.test.ts:108, packages/module-members/test/alone.test.ts:25 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `email` is an address, normalised and sealed.
- **S4** The rule `members.invitation.bringUp` allows an operator. An anonymous caller gets 401 "Sign in to do this."
- **S5** Any membership with the role `owner` ends the call; the tenant has its owner.
- **S6** Every pending owner invitation and the pending invitation of the same address are set to `withdrawn` in the same unit.
- **S7** A pending invitation with the role `owner` and no `invitedBy` is written, and the keyed timer `expire:<id>` is set.
- **S8** A delivery filler, when present, takes the token and the answer carries none. Two calls at the same moment on PostgreSQL leave one live owner invitation: the store refuses the second writer and the unit repeats once.

<!-- src: packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-members/src/actions/invitation/create-owner.ts:17-47, packages/module-members/src/policies/invitation/bring-up.ts:5-10, packages/module-members/src/entities/invitation.ts:33-38, packages/module-members/src/lib/issue-invitation.ts:32-80, packages/module-members/test/owner-index.test.ts:26 -->

## Settings and limits

- At most one pending owner invitation per tenant, held by a unique index on `role`.
- An invitation can be accepted for 7 days.

<!-- src: packages/module-members/src/entities/invitation.ts:33-38, packages/module-members/src/lib/invitation-lifetime-days.ts:2 -->

## Where to go next

- [Accept an invitation](accept-an-invitation.md): the invited person becomes the owner.
- [Settle an ended invitation](settle-an-ended-invitation.md): each withdrawn invitation settles in the same unit.
- [Expire an invitation](expire-an-invitation.md): the timer set in S7.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
