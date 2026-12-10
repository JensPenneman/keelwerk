# Settle an ended invitation

<!-- page: template=flow-page/1 head=a1eff492 -->

When an invitation leaves `pending`, the reaction `settleEndedInvitation` drops its address and asks the core to erase its id as a subject.

<!-- src: packages/module-members/src/reactions/settle-ended-invitation.ts:4-31 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Accept an invitation](accept-an-invitation.md), [Withdraw an invitation](withdraw-an-invitation.md), [Expire an invitation](expire-an-invitation.md), [Invite a person](invite-a-person.md), [Invite the first owner](invite-the-first-owner.md), [Change a role](change-a-role.md), [Remove a member](remove-a-member.md).

## Diagram

```mermaid
flowchart TD
  START(["An invitation event is committed"])
  S1{"Change sets a status other than pending?"}
  S2{"Row exists and is not pending?"}
  S3{"Accepted, or address already absent?"}
  S4["Drop the address, ask for erasure"]
  E1(["E1: no write"])
  E2(["E2: no write"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result      | When                                                                    | The caller receives                                                                 | Proved by                                                                                                                                                                                                                                                                                                                                                |
| --- | ----------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `no write`  | The change sets no status, or sets `pending`.                           | No HTTP answer; the reaction writes nothing.                                        | none                                                                                                                                                                                                                                                                                                                                                     |
| E2  | `no write`  | The invitation is gone or reads `pending`.                              | No HTTP answer; the reaction writes nothing.                                        | none                                                                                                                                                                                                                                                                                                                                                     |
| E3  | `continues` | The invitation is `accepted`, or its address is already absent.         | No HTTP answer; erasure of the id is requested, the address stays under the person. | [erasure.test.ts](../../test/erasure.test.ts): "accepting ends the invitation: its key is shredded, the address stays under the person"                                                                                                                                                                                                                  |
| E4  | `continues` | The invitation is `expired` or `withdrawn` and still holds its address. | No HTTP answer; the address is set to null and erasure of the id is requested.      | [ended-invitations.test.ts](../../test/ended-invitations.test.ts): "an expired invitation loses its address and its key, and its address is invited again"; [ended-invitations.test.ts](../../test/ended-invitations.test.ts): "the inviter withdraws, and the invitation is ended the same way; a person who is no admin cannot, and its token is dead" |

<!-- src: packages/module-members/src/reactions/settle-ended-invitation.ts:14-31, packages/module-members/test/erasure.test.ts:47, packages/module-members/test/ended-invitations.test.ts:64, packages/module-members/test/ended-invitations.test.ts:79 -->

## Steps

- **S1** The reaction runs inline on `members.invitation.changed`, in the same unit as the change. The change set of the event says whether a status was set.
- **S2** The row is loaded by the event's stream id; a row still `pending` is not an ended invitation.
- **S3** An accepted invitation keeps its address under the accepting person until that person is erased.
- **S4** The address is set to null, and `eraseOwnSubject` asks the core to erase the invitation's id, so the worker shreds the key that seals the address and its copies in change records. The erasure waits while a hold applies; the invitation ends anyway.

<!-- src: packages/module-members/src/reactions/settle-ended-invitation.ts:4-31 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/reactions/settle-ended-invitation.ts:14-17 -->

## Where to go next

- [Accept an invitation](accept-an-invitation.md): an accepted invitation settles in the same unit.
- [Find invitations of an erased person](find-invitations-of-an-erased-person.md): the erasure of a person reaches pending invitations.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
