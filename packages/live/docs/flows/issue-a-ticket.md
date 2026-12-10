# Issue a ticket

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person asks for a stream ticket that is valid for 60 seconds and opens one stream; the receipt keeps no ticket.

<!-- src: packages/live/src/tickets/issue-ticket.ts:12-18, packages/live/src/tickets/issue-ticket.ts:45, packages/live/src/tickets/ticket-lifetime-seconds.ts:2, packages/live/src/tickets/ticket-signed-in.ts:6-8 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A signed-in person calls live.ticket"])
  S1[["Common steps of an action call"]]
  S2{"Common steps pass?"}
  S3{"Rule live.ticket.signedIn allows the caller?"}
  S4{"Call at the backend or a tenant?"}
  S5{"Principal has a reference to resolve again?"}
  S6["Store the ticket row and answer the ticket"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.unsupported 422"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: ok 200"])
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
  S6 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result             | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                         |
| --- | ------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`           | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                              |
| E2  | `core.forbidden`   | The rule `live.ticket.signedIn` does not allow the caller.                 | 403.                                                                                                                              | none                                                                                                                                                                                                              |
| E3  | `core.unsupported` | The call is made at the deployment level.                                  | 422, and no row is written.                                                                                                       | [issue-ticket.test.ts](../../test/tickets/issue-ticket.test.ts): "live.ticket is unsupported and writes no row"                                                                                                   |
| E4  | `core.forbidden`   | The caller's principal has no reference that can be resolved again.        | 403: "Only a principal that can be resolved again may ask for a ticket."                                                          | none                                                                                                                                                                                                              |
| E5  | `ok`               | Every check passes.                                                        | 200 with `ticket` and `expiresAt`; the ticket appears in this answer only.                                                        | [issue-ticket.test.ts](../../test/tickets/issue-ticket.test.ts): "answers a kwst ticket and expiresAt 60 s later"; [issue-ticket.test.ts](../../test/tickets/issue-ticket.test.ts): "the receipt keeps no ticket" |

<!-- src: packages/live/src/tickets/issue-ticket.ts:13, packages/live/src/tickets/issue-ticket.ts:15, packages/live/src/tickets/issue-ticket.ts:20-27, packages/live/src/tickets/issue-ticket.ts:45, packages/live/src/tickets/ticket-signed-in.ts:6-8, packages/live/test/tickets/issue-ticket.test.ts:31, packages/live/test/tickets/issue-ticket.test.ts:69, packages/live/test/tickets/issue-ticket.test.ts:278 -->

## Steps

- **S1** The common steps of an action call run first; [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) describes them.
- **S2** The common steps check the input, so an `action` longer than 200 characters is refused before any rule is read.
- **S3** The rule `live.ticket.signedIn` allows a principal of kind `user`.
- **S4** The call must be at the backend or tenant level; a call at the deployment level is unsupported and writes no row.
- **S5** The principal must carry a `ref`, a reference that can be resolved again; without one the call is forbidden.
- **S6** keelwerk issues the ticket `kwst_<publicId>_<secret>` and stores a row with its keyed verifier, the principal reference, the action if given, endpoint `subscribe`, and an expiry 60 seconds after now.

<!-- src: packages/live/src/tickets/issue-ticket.ts:13, packages/live/src/tickets/issue-ticket.ts:20-30, packages/live/src/tickets/issue-ticket.ts:33-44, packages/live/src/tickets/ticket-signed-in.ts:6-8, packages/live/src/tickets/ticket-prefix.ts:1-2 -->

## Settings and limits

- At most `60` seconds of validity for each ticket; a fixed value, not a setting.
- At most `200` characters in the `action` input; a fixed value.

<!-- src: packages/live/src/tickets/ticket-lifetime-seconds.ts:2, packages/live/src/tickets/issue-ticket.ts:13 -->

## Where to go next

- [Redeem a ticket](redeem-a-ticket.md): a client presents the ticket to open its stream.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
