# Check an invitation token

<!-- page: template=flow-page/1 head=a1eff492 -->


Accept reads the token, finds its invitation and verifies the secret; every failure gives the one answer `members.invitation_invalid`.

<!-- src: packages/module-members/src/actions/invitation/accept.ts:27-53, packages/module-members/src/errors/invitation-invalid.ts:3-6 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Accept an invitation](accept-an-invitation.md).

## Diagram

```mermaid
flowchart TD
  START(["Accept checks the token"])
  S1["Read the token and find the invitation"]
  S2["Verify the secret"]
  S3{"Verified, pending and not expired?"}
  S4{"Invitation still holds its address?"}
  S5{"Inviter is still admin or owner?"}
  E1(["E1: members.invitation_invalid 404"])
  E2(["E2: members.invitation_invalid 404"])
  E3(["E3: members.invitation_invalid 404"])
  E4(["E4: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result                       | When                                                                        | The caller receives                                                    | Proved by                                                                                                                                                                                                                                                                                              |
| --- | ---------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `members.invitation_invalid` | The token is of another prefix, unknown, wrong, used, withdrawn or expired. | 404: "This invitation is invalid, expired, withdrawn or already used." | [invitations.test.ts](../../test/invitations.test.ts): "an invitation past its expiry is refused before its timer has run, and its address is invited again"; [invitations.test.ts](../../test/invitations.test.ts): "a second accept of one invitation is refused, by the same person and by another" |
| E2  | `members.invitation_invalid` | The pending invitation holds no address because an operator is erasing it.  | 404 with the same message.                                             | [erasure.test.ts](../../test/erasure.test.ts): "an accept after an operator began erasing the pending invitation is invalid and moves nothing"                                                                                                                                                         |
| E3  | `members.invitation_invalid` | The inviter is not an admin or the owner of the tenant any more.            | 404 with the same message.                                             | [inviter-removed.test.ts](../../test/inviter-removed.test.ts): "an invitation whose inviter is no admin any more is invalid even when it still reads as pending"                                                                                                                                       |
| E4  | `continues`                  | The token verifies and every check passes.                                  | No answer yet; accept goes on to its membership check.                 | [alone.test.ts](../../test/alone.test.ts): "the owner invites a user, who accepts with the token, gains the member role and is admitted by a rule using hasRole"                                                                                                                                       |

<!-- src: packages/module-members/src/actions/invitation/accept.ts:28-53, packages/module-members/src/errors/invitation-invalid.ts:3-6, packages/module-members/test/invitations.test.ts:84, packages/module-members/test/invitations.test.ts:95, packages/module-members/test/erasure.test.ts:144, packages/module-members/test/inviter-removed.test.ts:76, packages/module-members/test/alone.test.ts:48 -->

## Steps

- **S1** A token has the shape `kwi_<public id>_<secret>`. One that does not parse, or has another prefix, finds no invitation; otherwise the invitation is read by its `publicId`.
- **S2** The secret is verified in every case; a missing invitation is verified against a fixed absent verifier, so an unknown token costs one verification like a known one.
- **S3** The invitation must verify, be `pending` and have an `expiresAt` after now. A late timer lets nothing through, because the expiry is checked here.
- **S4** A pending row without an address cannot be accepted: there is nothing to move to the person.
- **S5** An invitation with an inviter needs that inviter to hold an `admin` or `owner` membership now; an owner invitation has no inviter.

<!-- src: packages/module-members/src/actions/invitation/accept.ts:28-53, packages/module-members/src/lib/invitation-token-prefix.ts:1-2, packages/module-members/src/entities/invitation.ts:10-24 -->

## Settings and limits

- Invitation lifetime: 7 days after issue; the token is refused from `expiresAt` on.
- Token prefix: `kwi`.

<!-- src: packages/module-members/src/lib/invitation-lifetime-days.ts:2, packages/module-members/src/lib/issue-invitation.ts:42, packages/module-members/src/lib/invitation-token-prefix.ts:1-2 -->

## Where to go next

- [Accept an invitation](accept-an-invitation.md): the call this check belongs to.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
