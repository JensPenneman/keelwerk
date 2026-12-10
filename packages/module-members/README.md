# @keelwerk/module-members

<!-- page: template=package-readme/1 head=a1eff492 -->

| Category  | On npm | Needs                     | Works with                                                                               |
| --------- | ------ | ------------------------- | ---------------------------------------------------------------------------------------- |
| ▲ Modules | no     | [Core](../core/README.md) | [Accounts module](../module-accounts/README.md), [Auth module](../module-auth/README.md) |

<!-- src: packages/module-members/package.json:4, packages/module-members/package.json:30-34, packages/module-members/src/base.ts:12 -->

<!-- table:end -->

Memberships, roles and invitations of one tenant: admins invite people by address, an invited person accepts with a one-time token, and the tenant keeps one owner.

<!-- src: packages/module-members/src/entities/invitation.ts:4-41, packages/module-members/src/entities/membership.ts:4-20, packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/invite.ts:16-25 -->

## Why use it

- Neither the token nor the address appears in plain text in any stored row, event, receipt, job or log line, and no refusal names them; the address is kept only sealed (in the invitation row and in sealed copies in change records).
- An invitation that ends without accept loses its address, and its key is shredded.
- A tenant holds one live owner, even when two calls run at the same moment.
- A removed or demoted admin whose session stays open invites nobody and grants no role.
- Another module cannot forge a `members.membership` for a person.

<!-- src: packages/module-members/test/secrecy.test.ts:48, packages/module-members/test/ended-invitations.test.ts:64, packages/module-members/test/owner-index.test.ts:26, packages/module-members/test/live-admin.test.ts:24, packages/module-members/test/live-admin.test.ts:44, packages/module-members/test/forged-membership.test.ts:8 -->

## What it adds

### Actions

| Action                                 | Kind              | Principal  | Runs | What it does                                                                                                                                |
| -------------------------------------- | ----------------- | ---------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `members.expireInvitation`             | internal command  | `service`  | sync | Marks a due pending invitation `expired`, or sets its timer again.                                                                          |
| `members.invitation.accept`            | entity command    | `user`     | sync | Turns a valid token into a membership with the invited role.                                                                                |
| `members.invitation.archive`           | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |
| `members.invitation.changes`           | generated query   | `not set`  | sync | Lists the ids of invitation rows changed since a state token.                                                                               |
| `members.invitation.createOwner`       | entity command    | `operator` | sync | Invites the first owner of a tenant; a repeat replaces the earlier invitation.                                                              |
| `members.invitation.get`               | generated query   | `not set`  | sync | Reads invitation rows by id under the caller's read plan.                                                                                   |
| `members.invitation.invite`            | entity command    | `user`     | sync | Invites an address as `admin`, `member` or `viewer`; the token appears once.                                                                |
| `members.invitation.query`             | generated query   | `not set`  | sync | Lists the invitation rows the caller may read, in pages.                                                                                    |
| `members.invitation.queryChanges`      | generated query   | `not set`  | sync | Lists invitation rows entering or leaving a query since a query state.                                                                      |
| `members.invitation.restore`           | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |
| `members.invitation.set`               | generated command | `not set`  | sync | Applies update, archive and restore items in one call; each item is judged on its own, so only a withdrawal of a pending invitation passes. |
| `members.invitation.update`            | generated command | `not set`  | sync | Withdraws a pending invitation; no other change is allowed.                                                                                 |
| `members.membership.archive`           | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |
| `members.membership.changeRole`        | entity command    | `user`     | sync | Sets a member's role to `admin`, `member` or `viewer`.                                                                                      |
| `members.membership.changes`           | generated query   | `not set`  | sync | Lists the ids of membership rows changed since a state token.                                                                               |
| `members.membership.get`               | generated query   | `not set`  | sync | Reads membership rows by id under the caller's read plan.                                                                                   |
| `members.membership.query`             | generated query   | `not set`  | sync | Lists the membership rows the caller may read, in pages.                                                                                    |
| `members.membership.queryChanges`      | generated query   | `not set`  | sync | Lists membership rows entering or leaving a query since a query state.                                                                      |
| `members.membership.removeMember`      | entity command    | `user`     | sync | Archives a member and withdraws the invitations they issued.                                                                                |
| `members.membership.restore`           | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |
| `members.membership.set`               | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |
| `members.membership.transferOwnership` | entity command    | `user`     | sync | Gives ownership to another member; the former owner becomes `admin`.                                                                        |
| `members.membership.update`            | generated command | `not set`  | sync | Open to no person; a call is refused.                                                                                                       |

<!-- src: packages/module-members/src/module.generated.ts:26-35, packages/module-members/src/actions/expire-invitation.ts:13-17, packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/create-owner.ts:17-22, packages/module-members/src/actions/invitation/invite.ts:16-25, packages/module-members/src/actions/membership/change-role.ts:14-18, packages/module-members/src/actions/membership/remove-member.ts:13-16, packages/module-members/src/actions/membership/transfer-ownership.ts:10-13, packages/core/src/registry/generated-actions-of.ts:20-64, packages/core/src/authorization/evaluate-gate.ts:18-32, packages/core/src/generated-actions/generated-set.ts:161-178, packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/test/live-admin.test.ts:104 -->

<!-- table:end -->

### Data

| Entity               | Id prefix | History | Data subject | Table                 | What it holds                                                                   |
| -------------------- | --------- | ------- | ------------ | --------------------- | ------------------------------------------------------------------------------- |
| `members.invitation` | `minv`    | `state` | `subject`    | `members__invitation` | One invitation: address, role, status, inviter, token parts and expiry.         |
| `members.membership` | `mbr`     | `chain` | `subject`    | `members__membership` | One member of the tenant: the person, the role and the invitation it came from. |

<!-- src: packages/module-members/src/entities/invitation.ts:4-8, packages/module-members/src/entities/membership.ts:4-7, packages/core/src/dsl/define-entity.ts:159-191, packages/module-members/migrations/own/0001-initial.ts:248, packages/module-members/migrations/own/0001-initial.ts:392 -->

<!-- table:end -->

`members.invitation` fields:

| Field           | Type     | Details                                         | What it holds                                                                                 |
| --------------- | -------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `subject`       | subject  | `indexed`                                       | The data subject: the invitation's own id while pending, the accepting person's after accept. |
| `email`         | string   | optional, `personal`, email format, sealed      | The invited address; dropped once the invitation ends without accept.                         |
| `role`          | enum     | `owner`, `admin`, `member` or `viewer`          | The role the invitation gives.                                                                |
| `status`        | enum     | `pending`, `accepted`, `withdrawn` or `expired` | Where the invitation stands.                                                                  |
| `invitedBy`     | subject  | optional                                        | The inviting person; absent for an owner invitation.                                          |
| `publicId`      | string   | `unique`                                        | The public part of the token.                                                                 |
| `tokenVerifier` | verifier | none                                            | A keyed hash of the token secret.                                                             |
| `expiresAt`     | instant  | none                                            | When the token stops working.                                                                 |
| `acceptedAt`    | instant  | optional                                        | When the invitation was accepted.                                                             |

<!-- src: packages/module-members/src/entities/invitation.ts:9-25, packages/module-members/src/entities/invitation.ts:26-38 -->

<!-- table:end -->

`members.membership` fields:

| Field          | Type      | Details                                | What it holds                                                          |
| -------------- | --------- | -------------------------------------- | ---------------------------------------------------------------------- |
| `subject`      | subject   | `unique`                               | The member, a data subject; one live membership per person and tenant. |
| `role`         | enum      | `owner`, `admin`, `member` or `viewer` | The member's role; exactly one.                                        |
| `invitationId` | reference | optional                               | The invitation the member accepted.                                    |

<!-- src: packages/module-members/src/entities/membership.ts:7-13, packages/module-members/src/entities/membership.ts:14-18, packages/module-members/src/lib/member-roles.ts:1-7 -->

<!-- table:end -->

### Events

This package declares no events.

<!-- src: packages/module-members/src/base.ts:9-16 -->

<!-- table:end -->

### Rules

| Rule                                     | Effect | Applies to                                                           | Principal  | What it means                                                                  |
| ---------------------------------------- | ------ | -------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------ |
| `members.invitation.adminsInvite`        | allow  | `members.invitation.invite`                                          | `user`     | Admins and the owner invite people.                                            |
| `members.invitation.adminsRead`          | allow  | the entity's reads                                                   | `user`     | Admins and the owner see the tenant's invitations.                             |
| `members.invitation.adminsWithdraw`      | allow  | `members.invitation.update`                                          | `user`     | Admins and the owner withdraw a pending invitation, never an owner invitation. |
| `members.invitation.bringUp`             | allow  | `members.invitation.createOwner`                                     | `operator` | An operator invites the first owner.                                           |
| `members.invitation.invitees`            | allow  | `members.invitation.accept`                                          | `user`     | A signed-in person accepts with a token.                                       |
| `members.invitation.withdraw`            | allow  | `members.invitation.update`                                          | `user`     | The inviter withdraws their own pending invitation while a member.             |
| `members.membership.adminsChangeRoles`   | allow  | `members.membership.changeRole`                                      | `user`     | Admins and the owner change a member's role.                                   |
| `members.membership.adminsRemoveMembers` | allow  | `members.membership.removeMember`                                    | `user`     | Admins and the owner remove a member.                                          |
| `members.membership.membersRead`         | allow  | the entity's reads                                                   | `user`     | Every member sees who belongs to the tenant.                                   |
| `members.membership.ownerKept`           | deny   | `update`, `archive`, `changeRole` and `removeMember` on a membership | any        | The owner row is out of reach and answers not found.                           |
| `members.membership.ownerTransfers`      | allow  | `members.membership.transferOwnership`                               | `user`     | Only the owner moves ownership.                                                |

<!-- src: packages/module-members/src/module.generated.ts:32-35, packages/module-members/src/policies/invitation/admins-invite.ts:6-12, packages/module-members/src/policies/invitation/admins-read.ts:6-12, packages/module-members/src/policies/invitation/admins-withdraw.ts:13-28, packages/module-members/src/policies/invitation/bring-up.ts:5-10, packages/module-members/src/policies/invitation/invitees.ts:6-11, packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/src/policies/membership/admins-change-roles.ts:6-12, packages/module-members/src/policies/membership/admins-remove-members.ts:6-12, packages/module-members/src/policies/membership/members-read.ts:6-12, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/module-members/src/policies/membership/owner-transfers.ts:6-12 -->

<!-- table:end -->

### Other parts

| Part                    | Kind                   | Plugs into                                                        | What it does                                                                                                                      |
| ----------------------- | ---------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `invitationDelivery`    | extension point, set   | fillers from other modules                                        | Takes fillers that send an invitation; each gets `email`, `token`, `role` and `expiresAt` and returns effects.                    |
| `members.roles`         | fill                   | the core's `principalEnrichers` extension point, through `toCore` | Gives a signed-in person of a tenant the role and membership of their live membership, once per session and at each revalidation. |
| `members.invitations`   | fill                   | the core's `erasureReach` extension point, through `toCore`       | Names the pending invitations to an erased person's addresses, found by the keyed digest of the address.                          |
| `settleEndedInvitation` | reaction, inline       | `members.invitation.changed`                                      | Drops the address of an ended invitation and asks the core to erase its id.                                                       |
| `toCore`                | contribution           | the core module                                                   | Carries the two fills into core.                                                                                                  |
| `0001-initial`          | migration, track `own` | the module's own tables                                           | Creates `members__invitation` and `members__membership` with their indexes.                                                       |

<!-- src: packages/module-members/src/extension-points/invitation-delivery.ts:5-24, packages/module-members/src/contributions/to-core/fills/principal-enrichers.ts:11-31, packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:11-25, packages/module-members/src/reactions/settle-ended-invitation.ts:14-31, packages/module-members/src/contributions/to-core/contribution.ts:3, packages/module-members/migrations/own/0001-initial.ts:1-8 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { defineApp } from '@keelwerk/core';
import { accounts } from '@keelwerk/module-accounts';
import { auth } from '@keelwerk/module-auth';
import { members } from '@keelwerk/module-members';

export const beside = defineApp({ id: 'beside', modules: [accounts, auth, members] as const });
```

- The module works alone, beside the Accounts and Auth modules, or beside either one.
- The Auth module signs people in; `members.invitation.accept` needs a signed-in person.
- Without a filler for `invitationDelivery`, `invite` and `createOwner` answer the token, and the caller hands it on; with one, the answer holds none.
- The role of a signed-in person reaches rules through `hasRole`, which reads memberships and never `roles`.

<!-- src: packages/module-members/src/module.test-d.ts:1-9, packages/module-members/src/module.test-d.ts:15-35, packages/module-members/src/base.ts:12, packages/module-members/src/policies/invitation/invitees.ts:6-11, packages/module-members/src/lib/issue-invitation.ts:78, packages/module-members/src/lib/has-role.ts:5-19 -->

## Flows

| Flow                                                                                       | Starts when                                         | Endings                     |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------- |
| [Accept an invitation](docs/flows/accept-an-invitation.md)                                 | A person calls members.invitation.accept            | 7: 1 ok, 4 refused, 2 other |
| [Check an invitation token](docs/flows/check-an-invitation-token.md)                       | Accept checks the token                             | 4: 3 refused, 1 other       |
| [Invite a person](docs/flows/invite-a-person.md)                                           | A person calls members.invitation.invite            | 7: 2 ok, 4 refused, 1 other |
| [Invite the first owner](docs/flows/invite-the-first-owner.md)                             | An operator calls members.invitation.createOwner    | 6: 2 ok, 3 refused, 1 other |
| [Change a role](docs/flows/change-a-role.md)                                               | A person calls members.membership.changeRole        | 7: 2 ok, 4 refused, 1 other |
| [Remove a member](docs/flows/remove-a-member.md)                                           | A person calls members.membership.removeMember      | 6: 1 ok, 4 refused, 1 other |
| [Transfer ownership](docs/flows/transfer-ownership.md)                                     | A person calls members.membership.transferOwnership | 7: 1 ok, 5 refused, 1 other |
| [Withdraw an invitation](docs/flows/withdraw-an-invitation.md)                             | A person calls members.invitation.update            | 4: 1 ok, 2 refused, 1 other |
| [Expire an invitation](docs/flows/expire-an-invitation.md)                                 | A timer runs members.expireInvitation               | 5: 2 ok, 1 refused, 2 other |
| [Settle an ended invitation](docs/flows/settle-an-ended-invitation.md)                     | An invitation event is committed                    | 4: 4 other                  |
| [Enrich a principal with its role](docs/flows/enrich-a-principal-with-its-role.md)         | A session opens or revalidates                      | 3: 3 other                  |
| [Find invitations of an erased person](docs/flows/find-invitations-of-an-erased-person.md) | The erasure step asks members.invitations           | 2: 2 other                  |
| [Update or archive a membership](docs/flows/update-or-archive-a-membership.md)             | A caller calls members.membership.update            | 2: 1 refused, 1 other       |

<!-- src: packages/module-members/src/actions/invitation/accept.ts:20-26, packages/module-members/src/actions/invitation/invite.ts:16-25, packages/module-members/src/actions/invitation/create-owner.ts:17-22, packages/module-members/src/actions/membership/change-role.ts:14-18, packages/module-members/src/actions/membership/remove-member.ts:13-16, packages/module-members/src/actions/membership/transfer-ownership.ts:10-13, packages/module-members/src/actions/expire-invitation.ts:13-17, packages/module-members/src/policies/invitation/withdraw.ts:11-25, packages/module-members/src/reactions/settle-ended-invitation.ts:14-17 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

| Code                         | Kind        | HTTP | Message                                                           |
| ---------------------------- | ----------- | ---- | ----------------------------------------------------------------- |
| `members.invitation_invalid` | `not_found` | 404  | "This invitation is invalid, expired, withdrawn or already used." |

<!-- src: packages/module-members/src/errors/invitation-invalid.ts:3-6 -->

<!-- table:end -->


| Code                         | HTTP | When                                                                                           | Flows                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------- | ---- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.conflict`              | 409  | The caller is a member already, an address has a live invitation, or the tenant has an owner.  | [Accept an invitation](docs/flows/accept-an-invitation.md), [Invite a person](docs/flows/invite-a-person.md), [Invite the first owner](docs/flows/invite-the-first-owner.md)                                                                                                                                                                                                                         |
| `core.forbidden`             | 403  | The session or the live membership lacks the needed role, or the caller is no person.          | [Accept an invitation](docs/flows/accept-an-invitation.md), [Invite a person](docs/flows/invite-a-person.md), [Invite the first owner](docs/flows/invite-the-first-owner.md), [Change a role](docs/flows/change-a-role.md), [Remove a member](docs/flows/remove-a-member.md), [Transfer ownership](docs/flows/transfer-ownership.md), [Withdraw an invitation](docs/flows/withdraw-an-invitation.md) |
| `core.not_found`             | 404  | The owner row, a missing row, or an invitation out of reach is called.                         | [Change a role](docs/flows/change-a-role.md), [Remove a member](docs/flows/remove-a-member.md), [Transfer ownership](docs/flows/transfer-ownership.md), [Withdraw an invitation](docs/flows/withdraw-an-invitation.md)                                                                                                                                                                               |
| `core.not_implemented`       | 501  | An outside caller calls the internal command.                                                  | [Expire an invitation](docs/flows/expire-an-invitation.md)                                                                                                                                                                                                                                                                                                                                           |
| `core.validation`            | 422  | An input breaks its schema, or the owner gives ownership to themselves.                        | [Accept an invitation](docs/flows/accept-an-invitation.md), [Invite a person](docs/flows/invite-a-person.md), [Invite the first owner](docs/flows/invite-the-first-owner.md), [Change a role](docs/flows/change-a-role.md), [Transfer ownership](docs/flows/transfer-ownership.md)                                                                                                                   |
| `members.invitation_invalid` | 404  | The token is wrong, unknown, used, withdrawn or expired, or its invitation cannot be accepted. | [Accept an invitation](docs/flows/accept-an-invitation.md), [Check an invitation token](docs/flows/check-an-invitation-token.md)                                                                                                                                                                                                                                                                     |

<!-- src: packages/module-members/src/actions/invitation/accept.ts:28-57, packages/module-members/src/actions/invitation/invite.ts:28-39, packages/module-members/src/actions/invitation/create-owner.ts:24-27, packages/module-members/src/actions/membership/change-role.ts:18-23, packages/module-members/src/actions/membership/transfer-ownership.ts:13-17, packages/module-members/src/lib/require-live-admin.ts:10-20, packages/module-members/src/policies/membership/owner-kept.ts:10-16, packages/core/src/write-path/load-target.ts:53-70, packages/core/src/invoker/stages/unknown-action.ts:4-10, packages/module-members/src/errors/invitation-invalid.ts:3-6 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

This package has no settings.

<!-- src: packages/module-members/src/base.ts:9-16 -->

<!-- table:end -->

### Fixed limits

| Limit                                | Value                                                  | Applies to                                                    |
| ------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------- |
| Invitation lifetime                  | `7` days from issue                                    | `members.invitation.invite`, `members.invitation.createOwner` |
| Accept token shape                   | `kwi_<public id>_<secret>`                             | `members.invitation.accept`                                   |
| Live owners per tenant               | `1`, held by a unique index on `role`                  | `members.membership`                                          |
| Pending owner invitations per tenant | `1`, held by a unique index on `role`                  | `members.invitation`                                          |
| Pending invitations per address      | `1`, held by a unique index on `email`                 | `members.invitation`                                          |
| Roles of a member                    | `owner`, `admin`, `member`, `viewer`; exactly one each | `members.membership`                                          |

<!-- src: packages/module-members/src/lib/invitation-lifetime-days.ts:2, packages/module-members/src/lib/issue-invitation.ts:42, packages/module-members/src/lib/invitation-token-prefix.ts:1-2, packages/module-members/src/entities/membership.ts:16-18, packages/module-members/src/entities/invitation.ts:26-38, packages/module-members/src/lib/member-roles.ts:1-7 -->

## Related packages

| Package                                         | Relation   | What it adds here                                                                                 |
| ----------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                       | needs      | The module base, fields, commands, rules, fills and extension points this module is built from.   |
| [Accounts module](../module-accounts/README.md) | works with | The addresses it holds for an erased person are searched for pending invitations.                 |
| [Auth module](../module-auth/README.md)         | works with | Signs a person in, so the person can accept an invitation; its addresses are searched on erasure. |

<!-- src: packages/module-members/package.json:30-34, packages/module-members/src/base.ts:12, packages/module-members/test/erasure-reach-living.test.ts:13, packages/module-members/test/erasure-reach-living.test.ts:34, packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:11-25 -->

<!-- table:end -->
