# Expire an invitation

<!-- page: template=flow-page/1 head=a1eff492 -->


The timer set when an invitation is issued runs an internal command that marks a due pending invitation `expired`.

<!-- src: packages/module-members/src/actions/expire-invitation.ts:4-35, packages/module-members/src/lib/issue-invitation.ts:43-50 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Invite a person](invite-a-person.md), [Invite the first owner](invite-the-first-owner.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A timer runs members.expireInvitation"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Caller is keelwerk own timer job?"}
  S4{"Invitation exists and is pending?"}
  S5{"Expiry still lies ahead?"}
  S6["Set status to expired"]
  E1(["E1: shared"])
  E2(["E2: core.not_implemented 501"])
  E3(["E3: no write"])
  E4(["E4: succeeded"])
  E5(["E5: succeeded"])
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
  S6 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E4,E5 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                                | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                    |
| --- | ---------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.          | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                         |
| E2  | `core.not_implemented` | A caller that is not keelwerk's own work calls the internal command.                | 501: "members.expireInvitation" is not an action of this app.                                                                     | none                                                                                                                                                                                                                                                                         |
| E3  | `no write`             | The invitation does not exist, or is not pending any more.                          | No HTTP answer; nothing changes.                                                                                                  | [ended-invitations.test.ts](../../test/ended-invitations.test.ts): "the timer that fires after a withdrawal writes no second erasure"                                                                                                                                        |
| E4  | `succeeded`            | The invitation is pending and its expiry lies ahead, because the timer fired early. | No HTTP answer; the timer `expire:<id>` is set again at the expiry.                                                               | [expiry.test.ts](../../test/expiry.test.ts): "a timer that decides before the expiry is set again and the invitation still ends"                                                                                                                                             |
| E5  | `succeeded`            | The invitation is pending and its expiry has passed.                                | No HTTP answer; the status becomes `expired`.                                                                                     | [expiry.test.ts](../../test/expiry.test.ts): "the first expiry of a run is the timer after the whole lifetime"; [invitations.test.ts](../../test/invitations.test.ts): "an invitation past its expiry is refused before its timer has run, and its address is invited again" |

<!-- src: packages/core/src/invoker/stages/unknown-action.ts:4-10, packages/module-members/src/actions/expire-invitation.ts:13-35, packages/module-members/src/actions/expire-invitation.ts:21-31, packages/module-members/test/ended-invitations.test.ts:185, packages/module-members/test/expiry.test.ts:38, packages/module-members/test/expiry.test.ts:50, packages/module-members/test/invitations.test.ts:84 -->

## Steps

- **S1** The timer that `issueInvitation` set starts the command with `{ invitationId }` as the module's own service principal; the call is admitted as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** An outside caller gets `core.not_implemented`, as for an action that is not there.
- **S4** The command is idempotent: a missing or settled invitation changes nothing.
- **S5** The node that decides can run a few milliseconds behind the one that fired the timer; the same keyed timer is then set again at the expiry.
- **S6** The row is updated to `expired`; the reaction that settles it runs in the same unit.

<!-- src: packages/module-members/src/actions/expire-invitation.ts:4-35, packages/module-members/src/lib/issue-invitation.ts:43-50, packages/core/src/invoker/stages/unknown-action.ts:4-10 -->

## Settings and limits

- The timer key is `expire:<invitation id>`; it fires at the invitation's `expiresAt`, 7 days after issue.

<!-- src: packages/module-members/src/lib/issue-invitation.ts:42-49, packages/module-members/src/lib/invitation-lifetime-days.ts:2 -->

## Where to go next

- [Settle an ended invitation](settle-an-ended-invitation.md): the expired invitation loses its address and is erased.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
